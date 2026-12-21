import {normalizeState, unlockedRooms, PRIZES, ROOMS, OUTFITS} from './game-rules.js';

export function gardenInventory(cloud, snapshot) {
    // A pending edit on this device is newer only when based on the current cloud revision.
    const hasCloudInventory = Array.isArray(cloud.owned) && Array.isArray(cloud.ownedRooms);
    const fromDevice = snapshot?.state && (!hasCloudInventory ||
        (snapshot.dirty && !snapshot.conflict && snapshot.revision >= cloud.progressRevision));
    const state = fromDevice ? normalizeState(snapshot.state) : null;
    const useCloud = hasCloudInventory && !state;
    const prizeIds = new Set(useCloud ? cloud.owned : state?.prizes ?? cloud.owned ?? []);
    const roomIds = new Set(useCloud ? cloud.ownedRooms : state ? unlockedRooms(state) : ['lavender']);
    const rooms = ROOMS.filter(room => roomIds.has(room.id));
    const room = state?.room ?? cloud.room;
    return {
        rooms,
        collectibles:PRIZES.filter(item => prizeIds.has(item.id)),
        room:rooms.find(r => r.id === room)?.id ?? rooms[0]?.id ?? 'lavender',
        outfit:OUTFITS.find(x => x.id === (state?.outfit ?? cloud.outfit)) ?? OUTFITS[0]
    };
}
