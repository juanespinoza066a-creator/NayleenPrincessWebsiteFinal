export function photoKey({week, index}) {
    return week + ':' + index;
}

export function weeklyPhotos(notes) {
    return notes.filter(note => note.published !== false && Number.isInteger(note.week) && note.week >= 1 && note.week <= 52)
        .sort((a, b) => b.week - a.week)
        .flatMap(note => {
            const count = Number.isInteger(note.photoCount) ? Math.max(0, Math.min(16, note.photoCount)) :
                Array.isArray(note.images) ? Math.min(16, note.images.length) : Number(Boolean(note.hasImage || note.image));
            return Array.from({length:count}, (_, index) => ({
                week:note.week, index, label:note.title || 'Week ' + note.week,
                alt:note.photoAlts?.[index] || note.imageAlt || 'Photo from week ' + note.week
            }));
        });
}

export function photoUrl({week, index}) {
    return 'api/weekly-notes?image=' + week + (index ? '&photo=' + index : '');
}

export function frameAlbum(profile) {
    let opening;
    function database() {
        return opening ??= new Promise((resolve, reject) => {
            const request = indexedDB.open('palace-garden-album', 1);
            request.onupgradeneeded = () => request.result.createObjectStore('frames');
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }
    async function transaction(mode, operation) {
        const db = await database();
        return new Promise((resolve, reject) => {
            const tx = db.transaction('frames', mode);
            const request = operation(tx.objectStore('frames'));
            tx.oncomplete = () => resolve(request.result);
            tx.onabort = () => reject(tx.error);
        });
    }
    const key = frame => profile + ':' + photoKey(frame);
    return {
        async read(frame) {
            try { return await transaction('readonly', store => store.get(key(frame))); }
            catch { return null; }
        },
        async remove(frame) {
            try { await transaction('readwrite', store => store.delete(key(frame))); }
            catch { /* The saved scene still removes the frame. */ }
        },
        async remember(frame, image) {
            try {
                const scale = Math.min(1, 400 / Math.max(image.naturalWidth, image.naturalHeight));
                const canvas = document.createElement('canvas');
                canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
                canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
                canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
                const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', .82));
                if (blob) await transaction('readwrite', store => store.put(blob, key(frame)));
            } catch { /* A full device can still display the published photo online. */ }
        }
    };
}
