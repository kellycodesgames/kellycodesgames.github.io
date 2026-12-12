export function renderCatalog(root, entries) {
  root.replaceChildren();
  if (!entries.length) {
    const empty = document.createElement('p');
    empty.textContent = 'No games have been added yet.';
    root.append(empty);
    return;
  }
  for (const game of entries) {
    const link = document.createElement('a');
    link.className = 'game-card-link';
    link.dataset.game = game.id;
    link.href = game.href;
    const art = document.createElement('img');
    art.src = game.cover;
    art.alt = '';
    art.width = 560; art.height = 480;
    const body = document.createElement('div');
    body.className = 'game-card-body';
    const status = document.createElement('p');
    status.className = 'game-status';
    status.textContent = game.status;
    const title = document.createElement('h2');
    title.textContent = game.title;
    const description = document.createElement('p');
    description.className = 'game-description';
    description.textContent = game.description;
    const skills = document.createElement('ul');
    skills.className = 'skill-tags';
    skills.setAttribute('aria-label', 'Skills to practice');
    for (const skill of game.skills) {
      const item = document.createElement('li');
      item.textContent = skill;
      skills.append(item);
    }
    const action = document.createElement('span');
    action.className = 'game-action';
    action.textContent = 'Open prototype →';
    body.append(status, title, description, skills, action);
    link.append(art, body);
    root.append(link);
  }
}
