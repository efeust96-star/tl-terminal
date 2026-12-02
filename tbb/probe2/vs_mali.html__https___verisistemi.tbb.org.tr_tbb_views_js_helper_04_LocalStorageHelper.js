function lsSet(name, obj) {
    localStorage.setItem(name, JSON.stringify(obj));
}

function lsGet(name) {
    var obj = localStorage.getItem(name);
    obj = JSON.parse(obj);
    return obj;
}

function ssSet(name, obj) {
    sessionStorage.setItem(name, JSON.stringify(obj));
}

function ssGet(name) {
    var obj = sessionStorage.getItem(name);
    obj = JSON.parse(obj);
    return obj;
}