function asBlob(dataUrl) {
  const index = dataUrl.indexOf(',')
  const bytes = Uint8Array.from(atob(dataUrl.slice(index + 1)), (char) => char.charCodeAt(0))
  return new Blob([bytes], { type: dataUrl.slice(5, index).split(';')[0] })
}

// 옷 정보와 사진을 같은 트랜잭션으로 갱신한다.
export async function openState(key, defaults, normalize = (s) => s) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open('pixelday', 2)
    request.onupgradeneeded = () => {
      const { result } = request
      if (!result.objectStoreNames.contains('profiles')) result.createObjectStore('profiles')
      if (!result.objectStoreNames.contains('photos')) result.createObjectStore('photos')
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('Database blocked'))
  })
  db.onversionchange = () => db.close()

  // 다른 탭의 변경을 덮어쓰지 않도록 마지막 저장본부터 읽는다.
  function update(mutate) {
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['profiles', 'photos'], 'readwrite')
      const store = transaction.objectStore('profiles'),
        photos = transaction.objectStore('photos')
      let next
      let failure
      transaction.onabort = () => reject(failure || transaction.error)
      transaction.oncomplete = () => resolve(next)
      const request = store.get(key)
      request.onsuccess = () => {
        try {
          next = { ...defaults(), ...request.result }
          const previousPhotos = (next.items || []).filter((item) => item.photo).map((item) => item.id)
          mutate(next, request.result)
          // 구버전 탭이 남긴 항목도 저장 직전에 검사한다.
          normalize(next)
          const currentPhotos = new Set()
          next.items = next.items.map((item) => {
            if (!item.photo) return item
            currentPhotos.add(item.id)
            if (typeof item.photo !== 'string') return item
            photos.put(asBlob(item.photo), [key, item.id])
            return { ...item, photo: true }
          })
          for (const id of previousPhotos) {
            if (!currentPhotos.has(id)) photos.delete([key, id])
          }
          store.put(next, key)
        } catch (error) {
          failure = error
          transaction.abort()
        }
      }
    })
  }

  const initial = await update((next, existing) => {
    if (existing) return
    const legacy = localStorage.getItem(key)
    if (legacy) Object.assign(next, JSON.parse(legacy))
  })
  try {
    localStorage.removeItem(key)
  } catch {}
  // 파일 백업은 현재 키의 옷장과 사진만 다룬다. 로그인 자격증명은 포함하지 않는다.
  const rollbackKey = key + '.restore-rollback.v1'
  const photoRange = (k) => IDBKeyRange.bound([k], [k, []], false, true)
  function backupSnapshot(rollback = false) {
    const target = rollback ? rollbackKey : key
    return new Promise((resolve, reject) => {
      const tx = db.transaction(['profiles', 'photos'], 'readonly')
      const profile = tx.objectStore('profiles').get(target),
        photos = tx.objectStore('photos'),
        keys = photos.getAllKeys(photoRange(target)),
        blobs = photos.getAll(photoRange(target))
      tx.onabort = () => reject(tx.error || Error('Backup read failed'))
      tx.oncomplete = () => {
        if (!profile.result) return resolve(null)
        resolve({ profile: profile.result, photos: keys.result.map((k, i) => [k[1], blobs.result[i]]) })
      }
    })
  }

  // 복구 직전의 데이터까지 같은 트랜잭션에서 보존한다. 용량 부족·오류면 변경 전체가 취소된다.
  function restoreBackup(incoming, incomingPhotos, expectedProfile) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(['profiles', 'photos'], 'readwrite')
      const profiles = tx.objectStore('profiles'), photos = tx.objectStore('photos')
      const current = profiles.get(key),
        oldKeys = photos.getAllKeys(photoRange(key)), oldBlobs = photos.getAll(photoRange(key))
      let error, count = 0
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(error || tx.error || Error('Restore failed'))
      const ready = () => {
        if (++count !== 3) return
        try {
          // 다른 탭이 미리보기 이후에 저장했으면 복구를 멈춘다.
          if (JSON.stringify(current.result) !== expectedProfile) throw Error('changed')
          const next = structuredClone(incoming)
          const before = JSON.stringify(next)
          normalize(next)
          if (JSON.stringify(next) !== before) throw Error('version')
          if (current.result) {
            profiles.put(current.result, rollbackKey)
            photos.delete(photoRange(rollbackKey))
            oldKeys.result.forEach((k, i) => photos.put(oldBlobs.result[i], [rollbackKey, k[1]]))
          }
          photos.delete(photoRange(key))
          incomingPhotos.forEach(([id, blob]) => photos.put(blob, [key, id]))
          profiles.put(next, key)
        } catch (e) {
          error = e
          tx.abort()
        }
      }
      current.onsuccess = oldKeys.onsuccess = oldBlobs.onsuccess = ready
    })
  }

  return {
    initial,
    backupSnapshot,
    restoreBackup,
    readProfile() {
      return new Promise((resolve, reject) => {
        const r = db.transaction('profiles').objectStore('profiles').get(key)
        r.onsuccess = () => resolve(r.result && normalize(r.result))
        r.onerror = () => reject(r.error)
      })
    },
    update,
    photo(id) {
      return new Promise((resolve, reject) => {
        const request = db.transaction('photos').objectStore('photos').get([key, id])
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
      })
    },
    clear() {
      return new Promise((resolve, reject) => {
        const transaction = db.transaction(['profiles', 'photos'], 'readwrite')
        transaction.oncomplete = () => resolve()
        transaction.onabort = () => reject(transaction.error)
        transaction.objectStore('profiles').delete(key)
        transaction.objectStore('profiles').delete(rollbackKey)
        transaction.objectStore('photos').delete(photoRange(key))
        transaction.objectStore('photos').delete(photoRange(rollbackKey))
      })
    },
  }
}

// 관리자는 외형 설정만 읽는다.
export async function readAppearance(key) {
  return new Promise((resolve) => {
    const r = indexedDB.open('pixelday', 2)
    r.onupgradeneeded = () => r.transaction.abort()
    r.onerror = r.onblocked = () => resolve(null)
    r.onsuccess = () => {
      const db = r.result
      if (!db.objectStoreNames.contains('profiles')) {
        db.close()
        return resolve(null)
      }
      const req = db.transaction('profiles').objectStore('profiles').get(key)
      req.onsuccess = () => resolve({ appearance: req.result?.appearance })
      req.onerror = () => resolve(null)
      db.close()
    }
  }).catch(() => null)
}
