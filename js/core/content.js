// Chargement du contenu du musée (fichiers JSON de /data) et index pratiques.
const FILES = ['rooms', 'village', 'guide', 'rewards'];

export async function loadContent(base = 'data/') {
  const [rooms, village, guide, rewards] = await Promise.all(
    FILES.map((name) => fetch(`${base}${name}.json`).then((r) => {
      if (!r.ok) throw new Error(`Impossible de charger ${name}.json`);
      return r.json();
    })),
  );
  return indexContent({ rooms, village, guide, rewards });
}

export function indexContent({ rooms, village, guide, rewards }) {
  const roomList = rooms.rooms;
  const roomsById = Object.fromEntries(roomList.map((r) => [r.id, r]));
  const works = rooms.works;
  const worksById = Object.fromEntries(works.map((w) => [w.id, w]));
  const worksByRoom = {};
  for (const w of works) (worksByRoom[w.room] ||= []).push(w);
  for (const list of Object.values(worksByRoom)) list.sort((a, b) => a.year - b.year);

  return {
    rooms: roomList,
    roomsById,
    finalRoom: rooms.finalRoom,
    works,
    worksById,
    worksByRoom,
    village,
    guide,
    rewards,
    /** Nombre d'œuvres à restaurer pour atteindre 100 % dans une salle. */
    goalOf(roomId) {
      const room = roomsById[roomId];
      return room?.goal ?? worksByRoom[roomId]?.length ?? 0;
    },
    roomName(roomId) {
      return roomId === 'hub' ? 'Casino du Futur' : roomId === '2046' ? rooms.finalRoom.name : roomsById[roomId]?.name ?? roomId;
    },
  };
}
