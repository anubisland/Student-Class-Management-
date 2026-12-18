// Validation for stored / imported family data.
// Values from a backup file or localStorage are interpolated into innerHTML,
// inline onclick handlers and style attributes, so ids, colors, days and the
// currency symbol must be restricted to safe shapes before the app uses them.

(function () {
    var SAFE_ID = /^[A-Za-z0-9_.-]{1,64}$/;
    var HEX_COLOR = /^#[0-9A-Fa-f]{3,8}$/;
    var DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    var DEFAULT_COLOR = '#3B82F6';
    var DEFAULT_CURRENCY = '$';

    function isSafeId(id) {
        if (typeof id === 'number') return Number.isFinite(id);
        return typeof id === 'string' && SAFE_ID.test(id);
    }

    function safeColor(color) {
        return typeof color === 'string' && HEX_COLOR.test(color) ? color : DEFAULT_COLOR;
    }

    function safeCurrency(curr) {
        if (typeof curr !== 'string' || curr.length === 0 || curr.length > 6) return DEFAULT_CURRENCY;
        return /[<>&"'`]/.test(curr) ? DEFAULT_CURRENCY : curr;
    }

    // Optional reference fields: absent is fine, present must be safe.
    function refsAreSafe(item, fields) {
        return fields.every(function (f) {
            return item[f] === undefined || item[f] === null || item[f] === '' || isSafeId(item[f]);
        });
    }

    function filterList(list, isValid, report) {
        if (!Array.isArray(list)) return [];
        return list.filter(function (item) {
            var ok = item && typeof item === 'object' && isValid(item);
            if (!ok) report.dropped++;
            return ok;
        });
    }

    function filterMap(map, isValid, report) {
        var out = {};
        if (!map || typeof map !== 'object' || Array.isArray(map)) return out;
        Object.keys(map).forEach(function (key) {
            if (!isSafeId(key)) { report.dropped++; return; }
            out[key] = filterList(map[key], isValid, report);
        });
        return out;
    }

    // Returns { data, dropped } where dropped counts rejected entries.
    function sanitizeData(raw) {
        var report = { dropped: 0 };
        var src = raw || {};
        var settings = Object.assign({ familyName: '' }, src.settings || {});
        settings.currency = safeCurrency(settings.currency);

        var children = filterList(src.children, function (c) {
            return isSafeId(c.id);
        }, report).map(function (c) {
            return Object.assign({}, c, { color: safeColor(c.color) });
        });

        var activities = filterList(src.activities, function (a) {
            return isSafeId(a.id) && refsAreSafe(a, ['childId']);
        }, report);

        var classes = filterMap(src.classes, function (c) {
            return isSafeId(c.id) && refsAreSafe(c, ['childId', 'activityId']);
        }, report);

        var schedules = filterMap(src.schedules, function (s) {
            return isSafeId(s.id) && refsAreSafe(s, ['childId', 'activityId']) &&
                typeof s.day === 'string' && DAYS.indexOf(s.day.toLowerCase()) !== -1;
        }, report);

        return {
            data: { settings: settings, children: children, activities: activities, classes: classes, schedules: schedules },
            dropped: report.dropped
        };
    }

    var api = { sanitizeData: sanitizeData, safeColor: safeColor, isSafeId: isSafeId };
    if (typeof window !== 'undefined') window.dataSanitizer = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
