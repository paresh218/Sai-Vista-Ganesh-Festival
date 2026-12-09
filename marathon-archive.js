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
  const nextId = video.dataset.nextVideoId;
  const part1 = document.getElementById('playMarathonPart1');
  const part2 = document.getElementById('playMarathonPart2');
  const fallback = document.getElementById('marathonVideoFallback');
  const hasSecond = /^[A-Za-z0-9_-]{11}$/.test(nextId);
  let selected = id, youtube, ready = false, started = false;

  function videoUrl(videoId, autoplay = false) {
    const params = new URLSearchParams({playsinline: '1', enablejsapi: '1', origin: location.origin});
    if (autoplay) params.set('autoplay', '1');
    return 'https://www.youtube-nocookie.com/embed/' + videoId + '?' + params;
  }
  function play(videoId) {
    selected = videoId;
    started = false;
    fallback.hidden = true;
    if (ready) youtube.loadVideoById(videoId);
    else player.src = videoUrl(videoId, true);
  }
  function connectPlayer() {
    youtube = new window.YT.Player(player, {events: {
      onReady: () => { ready = true; },
      onStateChange: event => {
        if (event.data === window.YT.PlayerState.PLAYING) started = true;
        if (event.data === window.YT.PlayerState.ENDED && started && selected === id && hasSecond) play(nextId);
      },
      onError: () => {
        started = false;
        fallback.href = 'https://www.youtube.com/watch?v=' + selected;
        fallback.textContent = 'Open Part ' + (selected === id ? '1' : '2') + ' on YouTube';
        fallback.hidden = false;
      }
    }});
  }

  player.src = videoUrl(id);
  player.referrerPolicy = 'strict-origin-when-cross-origin';
  player.allow = 'autoplay';
  player.loading = 'lazy';
  player.allowFullscreen = true;
  video.append(player);
  video.hidden = false;
  document.getElementById('marathonVideoPlaceholder').hidden = true;
  part1.hidden = false;
  part1.addEventListener('click', () => play(id));
  part2.hidden = !hasSecond;
  if (hasSecond) part2.addEventListener('click', () => play(nextId));

  if (window.YT?.Player) connectPlayer();
  else {
    const previousReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previousReady?.();
      connectPlayer();
    };
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      document.head.append(script);
    }
  }
})();
