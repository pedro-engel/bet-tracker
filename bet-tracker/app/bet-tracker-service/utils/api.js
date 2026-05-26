// Wraps fetch: adds JSON headers, rejects on non-ok responses with the server error message
sap.ui.define([], function () {
    "use strict";

    function apiFetch(sUrl, oOptions) {
        var oOpts = oOptions || {};
        var oHeaders = Object.assign({ "Content-Type": "application/json" }, oOpts.headers || {});
        return fetch(sUrl, Object.assign({}, oOpts, { headers: oHeaders }))
            .then(function (r) {
                if (!r.ok) {
                    return r.text().then(function (sBody) {
                        var sMsg;
                        try {
                            var oErr = JSON.parse(sBody);
                            sMsg = (oErr.error && oErr.error.message) ? oErr.error.message : sBody;
                        } catch (e) {
                            sMsg = sBody || ("HTTP " + r.status);
                        }
                        throw new Error(sMsg);
                    });
                }
                if (r.status === 204 || r.headers.get("content-length") === "0") {
                    return null;
                }
                return r.json();
            });
    }

    return { apiFetch: apiFetch };
});
