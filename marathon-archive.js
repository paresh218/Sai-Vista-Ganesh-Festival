(() => {
  const open = document.getElementById('openMarathonPhotos');
  const gallery = document.getElementById('marathonPhotosDialog');
  const frame = gallery.querySelector('iframe');
  const folder = '1SmNx6Qita0JcyYRi7RFemye9Mk7mZUSD';

  const navigation = document.getElementById('marathonPhotoNavigation');
  const previous = document.getElementById('previousMarathonPhoto');
  const next = document.getElementById('nextMarathonPhoto');
  const position = document.getElementById('marathonPhotoPosition');
  const minimize = document.getElementById('minimizeMarathonPhotos');
  const maximize = document.getElementById('maximizeMarathonPhotos');
  let photos, current = 0, loading;

  function resize(mode) {
    gallery.dataset.size = mode;
    minimize.textContent = mode === 'minimized' ? 'Restore' : 'Minimize';
    maximize.textContent = mode === 'maximized' ? 'Restore' : 'Maximize';
  }
  minimize.addEventListener('click', () => resize(gallery.dataset.size === 'minimized' ? '' : 'minimized'));
  maximize.addEventListener('click', () => resize(gallery.dataset.size === 'maximized' ? '' : 'maximized'));

  function showPhoto(index) {
    if (!photos?.[index]) return;
    current = index;
    const item = photos[current];
    frame.src = 'https://drive.google.com/file/d/' + item.id + '/preview';
    frame.title = item.name;
    position.textContent = 'Photo ' + (current + 1) + ' of ' + photos.length;
    previous.disabled = current === 0;
    next.disabled = current === photos.length - 1;
    navigation.hidden = false;
  }

  open.addEventListener('click', async () => {
    gallery.showModal();
    if (photos?.length) {
      showPhoto(current);
      return;
    }
    frame.src = 'https://drive.google.com/embeddedfolderview?id=' + folder + '#grid';
    const endpoint = window.SaiVistaMarathonConfig?.endpoint;
    if (!endpoint) return;
    if (!loading) {
      loading = fetch(endpoint, {
        method: 'POST',
        body: new URLSearchParams({payload: JSON.stringify({action: 'marathon-public-photos'})}),
        signal: AbortSignal.timeout(20000)
      }).then(response => response.json()).then(data => {
        if (data.ok && Array.isArray(data.photos)) {
          photos = data.photos.filter(item => typeof item?.name === 'string' && /^[A-Za-z0-9_-]+$/.test(item.id));
        }
      }).catch(() => {}).finally(() => { loading = undefined; });
    }
    await loading;
    if (gallery.open && photos?.length && navigation.hidden) showPhoto(current);
  });
  previous.addEventListener('click', () => showPhoto(current - 1));
  next.addEventListener('click', () => showPhoto(current + 1));
  gallery.addEventListener('keydown', event => {
    if (navigation.hidden || gallery.dataset.size === 'minimized') return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      showPhoto(current + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  gallery.addEventListener('close', () => {
    frame.removeAttribute('src');
    frame.title = 'Sai Vista Marathon photos';
    navigation.hidden = true;
    resize('');
    open.focus();
  });
  document.getElementById('openMarathonPhotosTab').addEventListener('click', () => {
    window.open('https://drive.google.com/drive/folders/' + folder, '_blank', 'noopener,noreferrer');
  });

  const video = document.getElementById('marathonVideo');
  const id = video.dataset.videoId;
  if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return;
  const player = document.createElement('iframe');
  player.title = 'Sai Vista Marathon 2026 video';
  const params = new URLSearchParams({playsinline: '1'});
  const nextId = video.dataset.nextVideoId;
  if (/^[A-Za-z0-9_-]{11}$/.test(nextId)) {
    params.set('playlist', nextId);
    const part2 = document.getElementById('playMarathonPart2');
    part2.hidden = false;
    part2.addEventListener('click', () => {
      player.src = 'https://www.youtube-nocookie.com/embed/' + nextId + '?playsinline=1&autoplay=1';
    });
  }
  player.src = 'https://www.youtube-nocookie.com/embed/' + id + '?' + params;
  const part1 = document.getElementById('playMarathonPart1');
  part1.hidden = false;
  part1.addEventListener('click', () => {
    const firstPart = new URL('https://www.youtube-nocookie.com/embed/' + id + '?' + params);
    firstPart.searchParams.set('autoplay', '1');
    player.src = firstPart.href;
  });
  player.allow = 'autoplay';
  player.loading = 'lazy';
  player.allowFullscreen = true;
  video.append(player);
  video.hidden = false;
  document.getElementById('marathonVideoPlaceholder').hidden = true;
})();
