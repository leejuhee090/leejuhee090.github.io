// 모든 모델은 같은 고개 각도와 얼굴 중심을 사용한다. 몸과 머리는 손대지 않는다.
export const models = [
  ['초코단추', '동글동글한 입체 눈', '#ffe4d3'],
  ['별사탕', '빛을 겹친 유리 눈', '#f1e5ff'],
  ['시큰둥', '눈꺼풀로 만든 곁눈질', '#dceeff'],
  ['어리둥절', '만화 눈과 삐죽한 부리', '#fff1bb'],
  ['도트냥', '픽셀로 찍은 고양이 눈', '#d6f5e9'],
]
export const moods = ['기본', '빵 터짐', '심쿵', '정색', '울먹']
export function paintFace(p, model, mood) {
  const ink = '#35212b',
    lip = '#843b42',
    white = '#fffdf6'
  const laugh = mood === 1,
    love = mood === 2,
    dead = mood === 3,
    cry = mood === 4
  p.save()
  p.translate(277, 293)
  p.rotate(-0.047)
  p.lineCap = p.lineJoin = 'round'
  function local(x, y, draw, sx = 1, sy = 1) {
    p.save()
    p.translate(x, y)
    p.scale(sx, sy)
    draw()
    p.restore()
  }
  function fill(path, color = ink) {
    p.fillStyle = color
    p.fill(new Path2D(path))
  }
  function line(path, width = 5, color = ink) {
    p.lineWidth = width
    p.strokeStyle = color
    p.stroke(new Path2D(path))
  }
  function oval(x, y, rx, ry, color = ink, rot = 0) {
    p.fillStyle = color
    p.beginPath()
    p.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2)
    p.fill()
  }
  function colors(g, stops) {
    stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c))
    return g
  }
  function grad(top, bottom, ...cs) {
    return colors(p.createLinearGradient(0, top, 0, bottom), cs)
  }
  function halo(x, y, w, h, c) {
    local(
      x,
      y,
      () => oval(0, 0, 1, 1, colors(p.createRadialGradient(0, 0, 0, 0, 0, 1), [c, c.slice(0, 7) + '00'])),
      w,
      h,
    )
  }
  function heart(x, y, r, c) {
    local(x, y, () => fill('M0 9 C-20 -3 -6 -14 0 -6 C7 -14 19 -3 0 9Z', c), r / 10, r / 10)
  }
  function spark(x, y, r, c = white) {
    local(x, y, () => fill('M0 -11 Q1 -1 9 0 Q1 1 0 11 Q-1 1 -9 0 Q-1 -1 0 -11', c), r / 10, r / 10)
  }
  function pair(x, y, fn) {
    for (const s of [-1, 1]) local(x * s, y, () => fn(s), s)
  }
  function blush(a = 1) {
    pair(96, 34, () => {
      halo(0, 0, 54, 26, love ? '#ff4066cc' : '#ff627e92')
      oval(0, 1, 25, 11, '#ff777923')
      if (love || laugh) line('M-14 4l4 -9 M-3 5l4 -9 M8 5l4 -9', 3, '#c83a588a')
      else if (a) {
        oval(-11, 1, 2.4, 2.4, '#ffeeddbb')
        oval(0, -3, 2, 2, '#ffeeddbb')
      }
    })
  }
  function tears(x, y, r = 1) {
    local(
      x,
      y,
      () => {
        fill('M0 -11 C-3 -5 -15 8 -9 14 C-3 24 12 17 10 8 Q9 3 0 -11', '#76c3e3')
        oval(-3, 8, 3, 5, white, 0.3)
      },
      r,
      r,
    )
  }
  function grin(size = 1) {
    local(
      0,
      43,
      () => {
        fill('M-25 -4 Q0 1 25 -4 C20 38 -20 38 -25 -4', lip)
        fill('M-20 -2 Q0 2 20 -2 L17 4 Q0 8 -17 4Z', white)
        fill('M-16 15 Q0 4 16 15 Q0 34 -16 15', '#ff8585')
      },
      size,
      size,
    )
  }
  // 굴곡이 있는 단추에 한 방향에서 들어오는 빛을 얹는다.
  function button() {
    blush()
    pair(72, 6, (s) => {
      line(cry ? 'M-13 -51Q-4 -43 13 -43' : dead ? 'M-14 -39H12' : 'M-14 -44Q0 -51 13 -43', 6, '#683e32')
      if (laugh) {
        line('M-22 4Q-2 -28 21 6', 10)
        return
      }
      if (dead) {
        line('M-19 0H19', 9)
        return
      }
      oval(0, 2, 23, 32, '#7b3d3530')
      oval(
        0,
        0,
        22,
        30,
        colors(p.createRadialGradient(-s * 6, -12, 1, 0, 0, 32), [
          '#754938',
          '#33222a',
          '#1e1521',
          '#64392e',
        ]),
      )
      if (love) heart(0, -1, 16, '#ff9daa')
      else {
        oval(-s * 6, -11, 7.3, 8.3, white)
        oval(s * 7, 9, 3, 3, '#ffdbbb')
        line('M-12 17 Q-3 27 10 19', 3, '#b97551')
      }
      if (cry) {
        oval(3, 21, 17, 7, '#b6e7fd')
        tears(13, 33)
      }
    })
    if (laugh) grin(1.15)
    else if (love) grin(0.75)
    else if (cry) line('M-14 57Q-6 44 0 52Q7 44 14 57', 5, lip)
    else line(dead ? 'M-10 47H10' : 'M-18 43 Q0 65 18 43', 6, '#663037')
    if (!dead) {
      oval(0, 27, 5, 3.4, '#dc805d')
      oval(-1, 26, 2, 1, '#ffddc7')
    }
  }
  // 눈꼬리, 홍채, 각막 하이라이트를 별도 레이어로 그린다.
  function glass() {
    blush(0)
    pair(68, 0, (s) => {
      line(
        cry ? 'M-22 -56 Q-7 -47 17 -44' : dead ? 'M-20 -36 L16 -43' : 'M-21 -45Q-3 -55 19 -45',
        4.2,
        '#774234',
      )
      if (laugh && s === 1) {
        line('M-29 6 Q-6 -15 32 -3 M17 -5l13 -9', 7)
        return
      }
      const top = dead ? 'M-32 -6Q-6 -4 35 -12' : 'M-32 6 C-30 -32 16 -42 33 -8'
      const eye = top + ' C30 34 -24 36 -32 6Z'
      fill(eye, grad(-16, 21, '#e8cfd3', '#fffef9', '#fff8ee'))
      p.save()
      p.clip(new Path2D(eye))
      local(dead ? -7 : -2, 0, () => {
        oval(0, 0, 26, 33, '#331e29')
        oval(0, 0, 23, 30, grad(-20, 25, '#271a32', '#522941', '#a65657', '#ffbf77'))
        oval(0, -5, 14, 21, '#241727')
        fill('M-19 9 Q0 30 19 9 Q5 39 -19 9', '#ffcf91')
        if (love) heart(0, -2, 16, '#ff88b3')
        else spark(-s * 8, -8, 12)
        oval(s * 10, -15, 4.8, 4.8, '#fff7fa')
        oval(s * 13, 6, 3, 3, white)
        oval(-s * 8, 12, 2.5, 2, '#fff4b9')
        if (cry) oval(0, 24, 27, 9, '#a6e4ffce')
      })
      p.restore()
      line(top, 6)
      fill(
        dead
          ? 'M16 -11Q30 -10 44 -18 Q39 -4 26 -4'
          : 'M-25 -14 Q-5 -38 24 -22 Q34 -15 46 -21 Q42 -10 32 -6 Q6 -37 -25 -14',
      )
      if (!dead) line('M22 -21l5 -10M29 -17l8 -9', 4)
      line('M-7 26Q7 28 19 21', 2.3, '#9e4e52')
      if (cry) tears(18, 32, 1.2)
      if (love) spark(40, 11, 9)
    })
    halo(0, 29, 13, 8, '#e85d448c')
    oval(-2, 26, 3.7, 1.9, white)
    halo(0, 53, 28, 13, '#ff5569ab')
    if (laugh || love) grin(love ? 0.68 : 0.86)
    else {
      line(cry ? 'M-10 54Q0 45 10 54' : dead ? 'M-9 54L10 52' : 'M-16 48Q0 60 16 48', 4, lip)
      oval(0, 58, 5, 1.5, '#ffe1d7')
    }
  }
  // 시선과 눈꺼풀을 따로 움직여 짝눈과 곁눈질을 만든다.
  function sideEye() {
    pair(70, 2, (s) => {
      const raised = s > 0 && !dead
      line(cry ? 'M-18 -49 L14 -38' : raised ? 'M-17 -45 Q4 -56 20 -41' : 'M-16 -34L17 -40', 8, '#50292a')
      if (laugh) {
        line('M-25 4 L14 -10 M-25 4L15 13', 8)
        return
      }
      const y = dead ? -4 : love ? -16 : cry ? -14 : raised ? -13 : 0
      const lid = 'M-34 ' + y + ' L34 ' + (y + (dead ? 0 : raised ? -3 : -6))
      const shape = lid + ' C34 40 -31 42 -34 ' + y + 'Z'
      fill(shape, '#fffbe9')
      p.save()
      p.clip(new Path2D(shape))
      if (love) heart(0, 5, 21, '#f44260')
      else {
        oval(dead ? 0 : s * 12, 0, 15, 23)
        if (!dead) oval(s * 12 - 4, -1, 3, 3, white)
      }
      p.restore()
      line(lid, 8)
      if (cry) tears(18, 33)
      if (!dead) line('M12 41l4 -9M22 41l4 -9M32 41l4 -9', 4, '#e67969')
    })
    if (laugh) grin(1.28)
    else if (dead) line('M-19 49H19', 6)
    else if (cry) line('M-18 54Q-10 47 0 54Q10 47 18 54', 5)
    else {
      fill('M4 49L17 47L12 61Z', white)
      line('M-21 45 Q-7 58 22 43 M19 39L24 46', 5)
    }
  }
  // 동공을 작게 두고 흰자 크기와 부리 모양으로 감정을 과장한다.
  function duck() {
    pair(66, 1, (s) => {
      const r = dead ? 29 : cry ? 38 : s < 0 ? 34 : 39
      if (laugh) {
        line('M-22 1L14 -12M-22 1L18 12', 9)
        return
      }
      oval(0, 0, r + 2, r + 2, '#502929')
      oval(0, 0, r, r, white)
      if (love) heart(0, 2, 25, '#ef4056')
      else oval(dead ? 0 : cry ? -3 : -10, s > 0 ? 0 : 4, dead ? 3.4 : cry ? 15 : 6, dead ? 4 : cry ? 18 : 7)
      if (cry) {
        oval(-7, -6, 5, 5, white)
        oval(0, 27, 23, 7, '#94dcff')
        tears(12, 42)
      }
      if (!dead && !love) line(cry ? 'M-16 -50L9 -45' : s > 0 ? 'M-10 -50Q0 -56 12 -53' : 'M-12 -41L9 -46', 5)
    })
    pair(106, 38, () => oval(0, 0, 17, 8, '#ff906a'))
    local(
      0,
      44,
      () => {
        if (laugh || love) {
          oval(0, 5, 28, 24, '#b05326')
          oval(0, 9, 24, 18, '#8c372d')
          oval(0, 16, 17, 10, '#fe8685')
        } else fill('M-29 0 Q-1 32 29 0Z', '#ef8d32')
        fill('M-30 0 Q-7 -23 0 -14 Q9 -21 30 0 Q0 12 -30 0', '#ffb740')
        line('M-29 0Q0 11 29 0', 3.8, '#a84927')
        oval(-7, -8, 4, 2, '#ffea92')
      },
      dead ? 0.76 : 1,
      dead ? 0.6 : 1,
    )
  }
  // 점 단위로 눈과 입을 찍는다. 샘플 확대나 사진 필터를 사용하지 않는다.
  function pixel() {
    const palette = {
      x: '#342031',
      w: white,
      o: '#fa8c83',
      h: '#fa456a',
      b: '#6ac9ef',
      g: '#397578',
      a: '#a8e4a4',
      y: '#ffdc78',
    }
    function stamp(rows, x, y, size = 5) {
      rows.forEach((row, j) =>
        Array.from(row).forEach((c, i) => {
          if (palette[c]) {
            p.fillStyle = palette[c]
            p.fillRect(x + i * size, y + j * size, size + 0.4, size + 0.4)
          }
        }),
      )
    }
    pair(71, 3, () => {
      if (!laugh) stamp(['.xxxxxx', 'xx....xx'], -18, -49, 4)
      const cat = [
        '..........xx',
        '..xxxxxxxxxx',
        '.xxxxxxxxxx.',
        'xxwwwxxxxxx.',
        'xxwwwxxxxxx.',
        'xxwwwxxxxxx.',
        'xxxxxxxxxxx.',
        'xgxxxxxxxgx.',
        'xgxxxxwxwgx.',
        'xagxxxxxgax.',
        '.xaagggaax..',
        '..xxxxxxx...',
      ]
      const eyes = [
        cat,
        ['........xx', '.....xxxx.', '...xxx....', '.xxx......', '...xxx....', '.....xxxx.', '........xx'],
        [
          '.hhh...hhh.',
          'hwwhh.hhhhh',
          'hwhhhhhhhhh',
          'hhhhhhhhhhh',
          '.hhhhhhhhh.',
          '..hhhhhhh..',
          '...hhhhh...',
          '....hhh....',
          '.....h.....',
        ],
        ['xxxxxxxxxxx', 'xxxxxxxxxxx', '...xxx.....', '...xxx.....'],
        [...cat.slice(0, 9), 'xbbbbbbbbbx.', '.bwbbbbbbb..', '........bb..', '........bw..', '........bb..'],
      ]
      stamp(eyes[mood], -29, [-31, -14, -21, -4, -31][mood])
      stamp(['.oo.oo.oo', 'oo.oo.oo.'], 8, 34, 4)
    })
    if (laugh)
      stamp(
        ['xx.......xx', 'xxxxxxxxxxx', '.xxxxxxxxx.', '.xxhhhhhxx.', '..xhhhhhx..', '...xxxxx...'],
        -27,
        39,
      )
    else if (dead) stamp(['xxxxx'], -12, 48)
    else if (cry) stamp(['..xx...xx..', '.xxxxxxxxx.', 'xx..xxx..xx'], -27, 46)
    else stamp(['x....x....x', 'xx..xxx..xx', '.xxxx.xxxx.'], -27, 44)
    if (love) pair(121, -25, () => stamp(['..y..', '..y..', 'yywyy', '..y..', '..y..'], -8, -8, 4))
  }
  ;[button, glass, sideEye, duck, pixel][model]()
  p.restore()
}
