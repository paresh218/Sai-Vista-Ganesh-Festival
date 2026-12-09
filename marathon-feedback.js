(() => {
  const form = document.getElementById('marathonFeedbackForm');
  const like = document.getElementById('marathonFeedbackLike');
  const likes = document.getElementById('marathonFeedbackLikes');
  const status = document.getElementById('marathonFeedbackStatus');
  const comments = document.getElementById('marathonFeedbackComments');
  const submit = form.querySelector('button[type="submit"]');
  let generation = 0, pending;

  const identity = () => {
    const session = window.SaiVistaAuthSession;
    return session?.token && session.expires > Date.now() ? session : null;
  };
  async function request(action, fields = {}, session = identity()) {
    const response = await fetch(window.SaiVistaMarathonConfig.endpoint, {
      method: 'POST', cache: 'no-store',
      body: new URLSearchParams({payload: JSON.stringify({
        action, ...fields, ...(session && {token: session.token, flat: session.flat})
      })}),
      signal: AbortSignal.timeout(15000)
    });
    const data = await response.json();
    if (!response.ok || data.ok !== true) throw Error(data.error || 'Feedback is temporarily unavailable.');
    return data;
  }
  function renderLikes(data) {
    like.setAttribute('aria-pressed', String(data.liked));
    like.textContent = data.liked ? 'Unlike' : 'Like';
    likes.textContent = data.likes + (data.likes === 1 ? ' like' : ' likes');
  }
  async function refresh() {
    const version = ++generation;
    like.setAttribute('aria-pressed', 'false');
    like.textContent = 'Like';
    like.disabled = true;
    submit.disabled = false;
    try {
      const data = await request('marathon-feedback');
      if (version !== generation) return;
      renderLikes(data);
      comments.replaceChildren(...data.comments.map(({name, text}) => {
        const card = document.createElement('article');
        card.className = 'update-card';
        const author = document.createElement('strong'), body = document.createElement('p');
        author.textContent = name;
        body.textContent = text;
        card.append(author, body);
        return card;
      }));
    } catch {
      if (version === generation) status.textContent = 'Feedback could not be loaded. Please refresh the page to retry.';
    } finally {
      if (version === generation) like.disabled = false;
    }
  }
  like.addEventListener('click', async () => {
    const session = identity();
    if (!session) { document.getElementById('residentLogin').click(); return; }
    const version = generation;
    like.disabled = true;
    try {
      const data = await request('marathon-feedback-like', {liked: like.getAttribute('aria-pressed') !== 'true'}, session);
      if (version === generation) renderLikes(data);
    } catch (error) { if (version === generation) status.textContent = error.message; }
    finally { if (version === generation) like.disabled = false; }
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const session = identity();
    if (!session) { document.getElementById('residentLogin').click(); return; }
    const {name, text, consent} = form.elements;
    const fields = {name: name.value.trim(), text: text.value.trim(), consent: consent.checked};
    const key = JSON.stringify([session.token, fields]);
    if (pending?.key !== key) pending = {key, id: crypto.randomUUID()};
    const version = generation;
    submit.disabled = true;
    try {
      await request('marathon-feedback-comment', {...fields, requestId: pending.id}, session);
      if (version !== generation) return;
      pending = undefined;
      form.reset();
      status.textContent = 'Thank you. Your feedback is pending committee approval.';
    } catch (error) { if (version === generation) status.textContent = error.message; }
    finally { if (version === generation) submit.disabled = false; }
  });
  for (const event of ['sai-vista-auth-ready', 'sai-vista-auth-cleared', 'sai-vista-private-signed-out']) {
    window.addEventListener(event, refresh);
  }
  refresh();
})();
