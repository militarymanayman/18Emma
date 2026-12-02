const cellStage = document.querySelector('#cell-stage');
const cellCount = document.querySelector('#cell-count');
const stageNote = document.querySelector('#stage-note');
const pool = window.foscoloPool;
const stateCookieName = 'foscolo-clicker-state';
const maxCookieLength = 3800;

function readSavedState() {
  const cookie = document.cookie
    .split('; ')
    .find((entry) => entry.startsWith(`${stateCookieName}=`));

  if (!cookie) return null;

  try {
    const value = decodeURIComponent(cookie.slice(stateCookieName.length + 1));
    const [version, savedNextPhoto, savedImages] = value.split('|');
    const imageIndexes = savedImages.split('.').map(Number);
    const nextPhoto = Number(savedNextPhoto);

    if (
      version !== 'v1' ||
      !Number.isInteger(nextPhoto) ||
      !imageIndexes.length ||
      imageIndexes.some((index) => !Number.isInteger(index) || index < 0 || index >= pool.length)
    ) {
      return null;
    }

    return { imageIndexes, nextPhoto: nextPhoto % pool.length };
  } catch {
    return null;
  }
}

function saveState(imageIndexes, nextPhoto) {
  const value = `v1|${nextPhoto}|${imageIndexes.join('.')}`;
  const cookie = `${stateCookieName}=${encodeURIComponent(value)}; Max-Age=31536000; Path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;

  // Browsers limit each cookie to roughly 4 KB. Avoid silently keeping stale state.
  if (cookie.length > maxCookieLength) {
    document.cookie = `${stateCookieName}=; Max-Age=0; Path=/; SameSite=Lax`;
    stageNote.textContent = 'Cookie storage is full; this cell arrangement may not be saved.';
    return;
  }

  document.cookie = cookie;
}

function updateCount() {
  cellCount.textContent = String(cellStage.children.length);
  stageNote.textContent = `${cellStage.children.length} little cells, and counting.`;
}

const initialImage = cellStage.querySelector('.cell img');
const initialSource = initialImage.getAttribute('src');
const initialIndex = pool.findIndex((photo) => photo.src === initialSource);
const savedState = readSavedState();
const imageIndexes = savedState?.imageIndexes ?? [Math.max(initialIndex, 0)];
let nextPhoto = savedState?.nextPhoto ?? (imageIndexes.length % pool.length);

// Restore the exact photo assigned to every cell, and the next image in the cycle.
imageIndexes.forEach((photoIndex, index) => {
  let cell;
  if (index === 0) {
    cell = cellStage.querySelector('.cell');
  } else {
    cell = cellStage.querySelector('.cell').cloneNode(true);
    cellStage.append(cell);
  }

  const image = cell.querySelector('img');
  image.src = pool[photoIndex].src;
  image.alt = pool[photoIndex].alt;
});
updateCount();

function divideCell(cell) {
  const originalImage = cell.querySelector('img');
  const newCell = cell.cloneNode(true);
  const newImage = newCell.querySelector('img');
  const photoIndex = nextPhoto;
  const photo = pool[photoIndex];

  newImage.src = originalImage.src;
  newImage.alt = originalImage.alt;
  newCell.classList.add('is-newborn');
  cell.classList.add('is-dividing');
  cellStage.append(newCell);

  nextPhoto = (nextPhoto + 1) % pool.length;
  imageIndexes.push(photoIndex);
  saveState(imageIndexes, nextPhoto);
  updateCount();

  newCell.addEventListener('animationend', () => {
    newImage.src = photo.src;
    newImage.alt = photo.alt;
    newCell.classList.remove('is-newborn');
  }, { once: true });

  cell.addEventListener('animationend', () => {
    cell.classList.remove('is-dividing');
  }, { once: true });
}

cellStage.addEventListener('click', (event) => {
  const cell = event.target.closest('.cell');
  if (cell && cellStage.contains(cell)) divideCell(cell);
});
