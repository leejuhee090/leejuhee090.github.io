function asBlob(dataUrl) {
  const index = dataUrl.indexOf(',');
  const bytes = Uint8Array.from(atob(dataUrl.slice(index + 1)), char => char.charCodeAt(0));
  return new Blob([bytes], {type:dataUrl.slice(5,index).split(';')[0]});
}

export async function openState(key, defaults) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open('pixelday', 2);
    request.onupgradeneeded = () => {
      const {result} = request;
      if (!result.objectStoreNames.contains('profiles')) result.createObjectStore('profiles');
      if (!result.objectStoreNames.contains('photos')) result.createObjectStore('photos');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Database blocked'));
  });
  db.onversionchange = () => db.close();

  function update(mutate) {
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['profiles','photos'], 'readwrite');
      const store = transaction.objectStore('profiles'), photos = transaction.objectStore('photos');
      let next;
      let failure;
      transaction.onabort = () => reject(failure || transaction.error);
      transaction.oncomplete = () => resolve(next);
      const request = store.get(key);
      request.onsuccess = () => {
        try {
          next = { ...defaults(), ...request.result };
          const previousPhotos = (next.items || []).filter(item => item.photo).map(item => item.id);
          mutate(next, request.result);
          const currentPhotos = new Set();
          next.items = next.items.map(item => {
            if (!item.photo) return item;
            currentPhotos.add(item.id);
            if (typeof item.photo !== 'string') return item;
            photos.put(asBlob(item.photo), [key,item.id]);
            return {...item,photo:true};
          });
          for (const id of previousPhotos) {
            if (!currentPhotos.has(id)) photos.delete([key,id]);
          }
          store.put(next, key);
        } catch (error) {
          failure = error;
          transaction.abort();
        }
      };
    });
  }

  const initial = await update((next, existing) => {
    if (existing) return;
    const legacy = localStorage.getItem(key);
    if (legacy) Object.assign(next, JSON.parse(legacy));
  });
  try { localStorage.removeItem(key); } catch {}
  return {
    initial,
    readProfile(){
      return new Promise((resolve,reject)=>{
        const r=db.transaction('profiles').objectStore('profiles').get(key);
        r.onsuccess=()=>resolve(r.result);
        r.onerror=()=>reject(r.error);
      });
    },
    update,
    photo(id) {
      return new Promise((resolve,reject) => {
        const request=db.transaction('photos').objectStore('photos').get([key,id]);
        request.onsuccess=()=>resolve(request.result);
        request.onerror=()=>reject(request.error);
      });
    },
    clear() {
      return new Promise((resolve, reject) => {
        const transaction = db.transaction(['profiles','photos'], 'readwrite');
        transaction.oncomplete = () => resolve();
        transaction.onabort = () => reject(transaction.error);
        transaction.objectStore('profiles').delete(key);
        transaction.objectStore('photos').delete(IDBKeyRange.bound([key],[key,[]],false,true));
      });
    }
  };
}

// The sample catalog is a read-only consumer, even before onboarding.
export async function readAppearance(key){
 return new Promise(resolve=>{
  const r=indexedDB.open('pixelday',2);
  r.onupgradeneeded=()=>r.transaction.abort();
  r.onerror=r.onblocked=()=>resolve(null);
  r.onsuccess=()=>{
   const db=r.result;
   if(!db.objectStoreNames.contains('profiles')){db.close();return resolve(null)}
   const req=db.transaction('profiles').objectStore('profiles').get(key);
   req.onsuccess=()=>resolve({appearance:req.result?.appearance});
   req.onerror=()=>resolve(null);
   db.close();
  };
 }).catch(()=>null)
}
