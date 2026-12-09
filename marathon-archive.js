(() => {
  const open = document.getElementById('openMarathonPhotos');
  const gallery = document.getElementById('marathonPhotosDialog');
  const frame = gallery.querySelector('iframe');
  const folder = '1SmNx6Qita0JcyYRi7RFemye9Mk7mZUSD';

  open.addEventListener('click', () => {
    gallery.showModal();
    frame.src = 'https://drive.google.com/embeddedfolderview?id=' + folder + '#grid';
  });
  gallery.addEventListener('close', () => {
    frame.removeAttribute('src');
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
