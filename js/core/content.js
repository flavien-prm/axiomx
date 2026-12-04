// Chargement du contenu du musée (fichiers JSON de /data) et index pratiques.
const FILES = ['rooms', 'guide', 'rewards'];

export async function loadContent(base = 'data/') {
  const [rooms, guide, rewards] = await Promise.all(
    // no-cache : le navigateur revérifie chaque fichier → toujours la dernière version des textes
    FILES.map((name) => fetch(`${base}${name}.json`, { cache: 'no-cache' }).then((r) => {
      if (!r.ok) throw new Error(`Impossible de charger ${name}.json`);
      return r.json();
    })),
  );
  return indexContent({ rooms, guide, rewards });
}

export function indexContent({ rooms, guide, rewards }) {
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
    secretRoom: rooms.secretRoom ?? null,
    hallNpcs: rooms.hall?.npcs ?? [],
    works,
    worksById,
    worksByRoom,
    guide,
    rewards,
    /** Nombre d'œuvres à restaurer pour atteindre 100 % dans une galerie. */
    goalOf(roomId) {
      const room = roomsById[roomId];
      return room?.goal ?? worksByRoom[roomId]?.length ?? 0;
    },
    roomName(roomId) {
      if (roomId === 'hall') return 'Grand Hall';
      if (roomId === rooms.finalRoom.id) return rooms.finalRoom.name;
      if (roomId === rooms.secretRoom?.id) return rooms.secretRoom.name;
      return roomsById[roomId]?.name ?? roomId;
    },
  };
}
