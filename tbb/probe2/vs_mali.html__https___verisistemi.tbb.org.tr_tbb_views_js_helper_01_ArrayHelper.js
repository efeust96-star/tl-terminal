/**
 * My namespace.
 * @namespace Array
 */
/**
 * @memberof Array
 * @method
 * @name remove 
 * @param {object} value array'den silinecek eleman
 * @returns {array}
 * @description Parametre olarak verilen elemanı diziden siler
 */
Array.prototype.remove = function(val) {
    for (var i = 0; i < this.length; i++) {
        if (this[i] === val) {
            this.splice(i, 1);
            i--;
        }
    }
    return this;
};
/**
 * @memberof Array
 * @method
 * @name removeByKey 
 * @param {string} key array'den silinecek olan elemana ait özellik
 * @param {object} value array'den silinecek olan elemana ait özelliğin değeri
 * @returns {array}
 * @description Parametre olarak verilen key value ikilisine sahip elemanı diziden siler
 */
Array.prototype.removeByKey = function(key, value) {
    for (var i = 0; i < this.length; i++) {
        if (this[i][key] === value) {
            this.splice(i, 1);
            i--;
        }
    }
    return this;
};
/**
 * @memberof Array
 * @method
 * @name clone 
 * @returns {array}
 * @description Dizinin bir kopyasını oluşturur
 */
Array.prototype.clone = function() {
    return this.concat();
};
/**
 * @memberof Array
 * @method
 * @name addUniqueByKey 
 * @param {string} key Unique'liği sağlayan alan
 * @param {object} obj Diziye eklenecek olan nesne
 * @description Parametre olarak verilen nesneyi, dizi içinde key parametresi eşleşen bir nesne yoksa diziye ekler
 */
Array.prototype.addUniqueByKey = function(key, obj) {
    var found = false;
    for (var i = 0; i < this.length; i++) {
        if (this[i][key] === obj[key]) {
            found = true;
            break;
        }
    }
    if (!found) {
        this.push(obj);
    }
    return !found;
};
/**
 * @memberof Array
 * @method
 * @name getByKey 
 * @param {string} key Unique'liği sağlayan alan
 * @param {object} obj Dizide aranacak olan nesne
 * @returns {object}
 * @description Parametre olarak verilen key özelliğine sahip nesneyi dizinin içinde arar ve geri döner
 */
Array.prototype.getByKey = function(key, obj) {
    if (key && obj)
        for (var i = 0; i < this.length; i++) {
            if (this[i][key] === obj[key]) {
                return this[i];
            }
        }
    return null;
};
/**
 * @memberof Array
 * @method
 * @name findByKey 
 * @param {string} key
 * @param {object} value
 * @returns {object}
 * @description Dizide parametre olarak verilen key value ikilisine sahip nesneyi geri döner
 */
Array.prototype.findByKey = function(key, value) {
    for (var i = 0; i < this.length; i++) {
        if (this[i][key] === value) {
            return this[i];
        }
    }
    return null;
};

/**
 * @memberof Array
 * @method
 * @name indexOfKey 
 * @param {string} key
 * @param {object} value
 * @returns {object}
 * @description Dizide parametre olarak verilen key value ikilisine sahip nesnenin indexini geri döner
 */
Array.prototype.indexOfKey = function(key, value) {
    for (var i = 0; i < this.length; i++) {
        if (this[i][key] === value) {
            return i;
        }
    }
    return null;
};
/**
 * @memberof Array
 * @method
 * @name sortAlphabetically 
 * @param {string} key Sıralamanın yapılacağı alan
 * @description Parametre olarak verilen alana göre diziyi alfabetik olarak sıralar
 */
Array.prototype.sortAlphabetically = function(key, asc) {
    asc = asc === undefined ? true : asc;
    if (platform || Object.values === undefined) {
        if (platform.name == "IE" || Object.values === undefined) {
            var collator = Intl.Collator();
            if (key) {
                this.sort(function(a, b) {
                    if (asc) {
                        return collator.compare(a[key], b[key]);
                    }
                    return collator.compare(b[key], a[key]);
                });
            } else {
                this.sort(function(a, b) {
                    if (asc) {
                        return collator.compare(a, b);
                    }
                    return collator.compare(b, a);
                });
            }
            return;
        }
    }
    if (key) {
        this.sort(function(a, b) {
            if (asc) {
                return a[key].localeCompare(b[key]);
            }
            return b[key].localeCompare(a[key]);
        });
    } else {
        this.sort(function(a, b) {
            if (asc) {
                return a.localeCompare(b);
            }
            return b.localeCompare(a);
        });
    }
};
/**
 * @memberof Array
 * @method
 * @name sortNumerically 
 * @param {string} key Sıralamanın yapılacağı alan
 * @param {boolean} asc Sıralamanın artan veya azalan yapılacağını belirtir. true == artan
 * @description Parametre olarak verilen alana göre diziyi nümerik olarak sıralar
 */
Array.prototype.sortNumerically = function(key, asc) {
    if (key) {
        this.sort(function(a, b) {
            if (asc) {
                return a[key] - b[key];
            } else {
                return b[key] - a[key];
            }
        });
    } else {
        this.sort();
    }
};
/**
 * @memberof Array
 * @method
 * @name diff 
 * @param {array} arr Karşılaştırılacak dizi
 * @returns {array}
 * @description İki dizi arasındaki farkı başka bir dizi olarak geri döner
 */
Array.prototype.diff = function(a) {
    return this.filter(function(i) { return a.indexOf(i) < 0; });
};
/**
 * @memberof Array
 * @method
 * @name countUnique 
 * @returns {number}
 * @description Dizinin unique eleman sayısını döner
 */
Array.prototype.countUnique = function() {
    return new Set(this).size;
};
/**
 * @memberof Array
 * @method
 * @name isEmpty 
 * @param {boolean}
 * @description Array boş ise true, dolu ise false döner
 */
Array.prototype.isEmpty = function() {
    return this.length == 0;
};

/**
 * @memberof Array
 * @method
 * @name findMin 
 * @param {string} key
 * @description Arrayde belirli bir alana göre min değeri içeren indexi döner
 */
Array.prototype.findMin = function(key) {
    if (this.length < 1) {
        return -1;
    }

    var minVal;
    var minIndex = 0;
    if (key) {
        minVal = this[0][key];
        for (var i = 1; i < this.length; i++) {
            if (this[i][key] < minVal) {
                minVal = this[i][key];
                minIndex = i;
            }
        }
    } else {
        minVal = this[0];
        for (var i = 1; i < this.length; i++) {
            if (this[i] < minVal) {
                minVal = this[i];
                minIndex = i;
            }
        }
    }
    return minIndex;
};

/**
 * @memberof Array
 * @method
 * @name findMax 
 * @param {string} key
 * @description Arrayde belirli bir alana göre min değeri içeren indexi döner
 */
Array.prototype.findMax = function(key) {
    if (this.length < 1) {
        return -1;
    }

    var maxVal;
    var maxIndex = 0;
    if (key) {
        maxVal = this[0][key];
        for (var i = 1; i < this.length; i++) {
            if (this[i][key] > maxVal) {
                maxVal = this[i][key];
                maxIndex = i;
            }
        }
    } else {
        maxVal = this[0];
        for (var i = 1; i < this.length; i++) {
            if (this[i] > maxVal) {
                maxVal = this[i];
                maxIndex = i;
            }
        }
    }
    return maxIndex;
};

/**
 * @memberof Array
 * @method
 * @name getByKey 
 * @param {string} key Unique'liği sağlayan alan
 * @param {object} obj Dizide aranacak olan nesne
 * @returns {object}
 * @description Parametre olarak verilen key özelliğine sahip nesneyi dizinin içinde arar ve geri döner
 */
Array.prototype.containsBasic = function(val) {
    if (val)
        for (var i = 0; i < this.length; i++) {
            if (this[i] === val) {
                return i;
            }
        }
    return -1;
};



/**
 * @memberof Array
 * @method
 * @name getByKey 
 * @param {string} key Unique'liği sağlayan alan
 * @param {object} obj Dizide aranacak olan nesne
 * @returns {object}
 * @description Parametre olarak verilen key özelliğine sahip nesneyi dizinin içinde arar ve geri döner
 */
Array.prototype.contains = function(key, obj) {
    if (key && obj)
        for (var i = 0; i < this.length; i++) {
            if (this[i][key] === obj[key]) {
                return true;
            }
        }
    return false;
};

/**
 * @memberof Array
 * @method
 * @name containsVal 
 * @param {string} key Unique'liği sağlayan alan
 * @param {object} val Dizide aranacak olan nesne
 * @returns {object}
 * @description Parametre olarak verilen key özelliğine sahip nesneyi dizinin içinde arar ve geri döner
 */
Array.prototype.containsVal = function(key, val) {
    if (key && val)
        for (var i = 0; i < this.length; i++) {
            if (this[i][key] == val) {
                return true;
            }
        }
    return false;
};

/**
 * @memberof Array
 * @method
 * @name produceSubArray 
 * @param {string} key Unique'liği sağlayan alan
 * @returns {object}
 * @description Parametre olarak verilen key özelliğine sahip nesneyi dizinin içinde arar ve geri döner
 */
Array.prototype.produceSubArray = function(key) {
    var returnArr = new Array();
    for (var i = 0; i < this.length; i++) {
        returnArr.push(this[i][key]);
    }

    return returnArr;
};

/**
 * @memberof Array
 * @method
 * @name produceSubArray 
 * @param {string} key Unique'liği sağlayan alan
 * @returns {object}
 * @description Parametre olarak verilen key özelliğine sahip nesneyi dizinin içinde arar, ekstra alanı da bu nesneye ekler ve geri döner
 */
Array.prototype.produceSubArrayWithExtras = function(key, extraFields) {
    var returnArr = new Array();
    for (var i = 0; i < this.length; i++) {
        var elem = this[i][key];
        for (var j = 0; j < extraFields.length; j++) {
            var extraField = extraFields[j];
            elem[extraField] = this[i][extraField];
        }
        returnArr.push(elem);
    }

    return returnArr;
};

/**
 * @memberof Array
 * @method
 * @name addUnique 
 * @param {value} val Diziye eklenecek olan nesne
 * @description Parametre olarak verilen nesneyi, dizi içinde key parametresi eşleşen bir nesne yoksa diziye ekler
 */
Array.prototype.addUnique = function(val) {
    var found = false;
    for (var i = 0; i < this.length; i++) {
        if (this[i] === val) {
            found = true;
            break;
        }
    }
    if (!found) {
        this.push(val);
    }
    return !found;
};

/**
 * @memberof Array
 * @method
 * @name lengthReal 
 * @returns {object}
 * @description Dizide parametre olarak verilen key value ikilisine sahip nesneyi geri döner
 */
Array.prototype.lengthReal = function() {
    var sizeReal = 0;
    for (var i = 0; i < this.length; i++) {
        if (this[i] != undefined) {
            sizeReal++;
        }
    }
    return sizeReal;
};

/**
 * @memberof Array
 * @method
 * @name distinctArrayByKey 
 * @param {string} key
 * @returns {object}
 * @description Verilen key türünde distinct elemanları içeren liste döner
 */
Array.prototype.distinctArrayByKey = function(key) {
    var returnArr = new Array();
    for (var i = 0; i < this.length; i++) {
        returnArr.addUniqueByKey(key, this[i]);
    }
    return returnArr;
};

/**
 * @memberof Array
 * @method
 * @name filterByKey 
 * @param {string} key
 * @param {string} value
 * @description Verilen key value üzerinden diziyi filtreyerek bir liste döner
 */
Array.prototype.filterByKey = function(key, value) {
    var returnArr = new Array();
    for (var i = 0; i < this.length; i++) {
        if (this[i][key] == value) {
            returnArr.push(this[i]);
        }
    }
    return returnArr;
};

Array.prototype.equals = function(array, strict) {
    if (!array)
        return false;

    if (arguments.length == 1)
        strict = true;

    if (this.length != array.length)
        return false;

    for (var i = 0; i < this.length; i++) {
        if (this[i] instanceof Array && array[i] instanceof Array) {
            if (!this[i].equals(array[i], strict))
                return false;
        } else if (strict && this[i] != array[i]) {
            return false;
        } else if (!strict) {
            return this.sort().equals(array.sort(), true);
        }
    }
    return true;
}

Array.prototype.removeValue = function(name, value) {
    var array = $.map(this, function(v, i) {
        return v[name] === value ? null : v;
    });
    this.length = 0; //clear original array
    this.push.apply(this, array); //push all elements except the one we want to delete
}

Array.prototype.sortByTwoKey = function(key1, key2) {
    this.sort(function(a, b) {
        var aSize = a[key1];
        var bSize = b[key1];
        var aLow = a[key2];
        var bLow = b[key2];
        if (aSize == bSize) {
            return (aLow < bLow) ? -1 : (aLow > bLow) ? 1 : 0;
        } else {
            return (aSize < bSize) ? -1 : 1;
        }
    });
}

Array.prototype.expandArrayWithKey = function(key) {

    var returnArr = new Array();
    for (var i = 0; i < this.length; i++) {
        var obj = {};
        obj[key] = this[i];
        returnArr.push(obj);
    }
    return returnArr;

}

Array.prototype.includes = function(obj) {
    var newArr = this.filter(function(el) {
        return el == obj;
    });
    return newArr.length > 0;
}