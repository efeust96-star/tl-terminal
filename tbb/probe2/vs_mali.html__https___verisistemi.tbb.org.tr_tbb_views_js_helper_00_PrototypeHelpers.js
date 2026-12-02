String.prototype.replaceAll = function(search, replacement) {
    var target = this;
    return target.replace(new RegExp(search, 'g'), replacement);
};

if (Function.prototype.name === undefined) {
    // Add a custom property to all function values
    // that actually invokes a method to get the value
    Object.defineProperty(Function.prototype, 'name', {
        get: function() {
            return /function ([^(]*)/.exec(this + "")[1];
        }
    });
}

function getArrayFromObject(obj) {

    var returnArr = new Array();
    for (var key in obj) {
        if (obj.hasOwnProperty(key)) {
            if (obj[key] != undefined) {
                returnArr.push(obj[key]);
            }
        }
    }
    return returnArr;
}



(function($) {
    if (platform || Object.values === undefined) {
        if (platform.name == "IE" || Object.values === undefined) {
            ObjectValues = function(obj) {
                if (obj) {
                    var values = Object.keys(obj).map(function(e) {
                        return obj[e];
                    });
                    return values;
                }
                return [];
            }
        } else {
            ObjectValues = Object.values;
        }
    } else {
        ObjectValues = Object.values;
    }


    if (platform || Object.assign === undefined) {
        if (platform.name == "IE" || Object.assign === undefined) {
            Object.assign = jQuery.extend;
        }
    }
}(jQuery));