const colors = new Set(['#70468a', '#ba466d', '#44776b', '#303047']);
export function validDrawing(strokes) {
    if (!Array.isArray(strokes) || strokes.length > 100) return false;
    let total = 0;
    return strokes.every(stroke => {
        if (!stroke || !colors.has(stroke.color) || !Array.isArray(stroke.points) ||
            !stroke.points.length || (total += stroke.points.length) > 6000) return false;
        return stroke.points.every(point => Array.isArray(point) && point.length === 2 &&
            point.every(n => Number.isInteger(n) && n >= 0 && n <= 1000));
    });
}

