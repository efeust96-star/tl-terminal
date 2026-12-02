initTour("mali");
var hasChange = {};
hasChange.maliTablolar = false;
hasChange.bankaGruplari = false;
hasChange.bankalar = false;
hasChange.donemler = false;


var mobileRefresh = {};
mobileRefresh.maliTablolar = false;
mobileRefresh.bankaGruplari = false;
mobileRefresh.bankalar = false;

var feedFromLocalStorage = false;


var selected = {};
selected.maliTablolar = {};
selected.maliTablolarArr = new Array();
selected.donemlerSliderPoints = new Array();
selected.donemlerInRange = new Array();
selected.donemlerIds = new Array();
selected.bankalarIds = new Array();
selected.bankalar = new Array();
selected.bankaGruplariArr = new Array();
selected.bankaGruplariParams = new Array();

var props_donemlerSlider = {};
var props_donemlerSelector = {};

var paramCounts = {};
paramCounts.maliTablolar = '';
paramCounts.bankalar = '';
paramCounts.donemler = '';
paramCounts.bankaGruplari = '';

var selected2 = {};
selected2.donemlerIds = new Array();
selected2.bankalarIds = new Array();

//--- component instances
var dx_maliTablolar;
var dx_donemler;
var dx_bankalar;
var dx_bankaGruplari;
var dx_selectedNode;

var dx_fbs_maliTablolar;
var dx_fbs_bankaGruplari;

var props_maliTablolar = {};
props_maliTablolar.expandedItems = {};
props_maliTablolar.selectedItems = {};
var props_bankaGruplari = {};
props_bankaGruplari.expandedItems = {};
props_bankaGruplari.selectedItems = {};
var props_bankalar = {};
props_bankalar.selectedItems = {};

var months = ['Ocak', 'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']; //undefined olmaması için iki adet Ocak ayı eklendi
var monthsEn = ['January', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
var monthMap = {};
for (var i = 0; i < months.length; i++) {
    monthMap[months[i]] = months[i];
}

if (currentLanguage == "en") {
    for (var i = 0; i < months.length; i++) {
        monthMap[months[i]] = monthsEn[i];
    }
    months = monthsEn;
}


jQuery(document).ready(function() {

    $("#donemlerSelectAllBtn").text(l("selectAll"));
    $("span[tag='maliTablo']").text(l("maliTabloHeader"));
    $("span[tag='bankaGrup']").text(l("bankaGrupHeader"));
    $("span[tag='banka']").text(l("bankaHeader"));
    $("span[tag='donem']").text(l("donemHeader"));
    $("span[tag='value']").text(l("valueHeader"));
    $("span[tag='unit']").text(l("unitHeader"));
    $("button[tag='clear']").text(l("clear"));
    $("button[tag='takeReport']").text(l("takeReport"));
    $("span[tag='reportResult']").text(l("reportResult"));
    $("div[tag='bankTab']").text(l("bankTab"));
    $("div[tag='bankGroupTab']").text(l("bankGroupTab"));
    $("span[tag='reportChart']").text(l("reportChart"));




    localStorage.setItem("selected_menu", 0);
    var ls_maliTablolar = lsGet("mlt_selected");
    if (ls_maliTablolar != undefined || ls_maliTablolar != null) {
        feedFromLocalStorage = true;
        selected.donemlerIds = ls_maliTablolar.donemlerIds;
        selected.maliTablolarArr = ls_maliTablolar.maliTablolarArr;
        selected.bankalarIds = ls_maliTablolar.bankalarIds;
        selected.donemlerSliderPoints = ls_maliTablolar.donemlerSliderPoints;
        selected.TP = ls_maliTablolar.TP;
        selected.YP = ls_maliTablolar.YP;
        selected.TOPLAM = ls_maliTablolar.TOPLAM;
        selected.birim = ls_maliTablolar.birim;
        var ls_maliTablolar_props = lsGet("mlt_props_maliTablolar");
        if (ls_maliTablolar_props != undefined || ls_maliTablolar_props != null) {
            props_maliTablolar = ls_maliTablolar_props;
        }
        var ls_bankalar_props = lsGet("mlt_props_bankalar");
        if (ls_bankalar_props != undefined || ls_bankalar_props != null) {
            props_bankalar = ls_bankalar_props;
        }
        var ls_bankaGruplari_props = lsGet("mlt_props_bankaGruplari");
        if (ls_bankaGruplari_props != undefined || ls_bankaGruplari_props != null) {
            props_bankaGruplari = ls_bankaGruplari_props;
        }
        var ls_donemlerSlider_props = lsGet("mlt_props_donemlerSlider");
        if (ls_donemlerSlider_props != undefined || ls_donemlerSlider_props != null) {
            props_donemlerSlider = ls_donemlerSlider_props;
        }
        var ls_donemlerSelector_props = lsGet("mlt_props_donemlerSelector");
        if (ls_donemlerSelector_props != undefined || ls_donemlerSelector_props != null) {
            props_donemlerSelector = ls_donemlerSelector_props;
        }


        // initFields(true);
        // cacheMaliTablolarData(initFields, true);
        cacheMaliTablolarData().done(function() {
            templateControl();
            initFields(true);
        })

    } else {
        cacheMaliTablolarData().done(function() {
            var fromTemplate = templateControl();
            if (fromTemplate == true) {
                initFields(true);
            } else {
                initFields(undefined);
            }
        })
    }
    refreshNavMenu();
    assignMouseEvents();


});

function maliTablolarBasketHandler(node) {
    if (node.itemData.PID) {
        findDaddy(selected.maliTablolar, node.itemData.PID);
    } else {
        if (node.selected) {
            applySelectionOnTreeNode(selected.maliTablolar, node);
        } else {
            delete selected.maliTablolar[node.itemData.ID];
        }
    }
}

function applySelectionOnTreeNode(selectionObj, node) {
    if (node.itemData) {
        selectionObj[node.itemData.ID] = node.itemData;
        for (let i = 0; i < node.children.length; i++) {
            applySelectionOnTreeNode(selectionObj[node.itemData.ID], node.children[i]);
        }
    }
}


function findDaddy(obj, pid, level) {
    if (level == undefined || level == NaN) {
        level = 0;
    }

    var keys = Object.keys(obj);
    for (var i = 0; i < keys.length; i++) {
        if (obj[keys[i]] !== undefined) {
            if (obj[keys[i]] == pid) {
                return;
            }
            if ((typeof obj[keys[i]]) !== "string") {
                findDaddy(obj[keys[i]], pid, level + 1);
            }

        }
    }
}


function getRangeDonems() {
    getDonemIds(selected.donemlerSliderPoints).done(function(responseJSON) {
        selected.donemlerInRange = new Array();
        for (var i = 0; i < responseJSON.length; i++) {
            var temp = mlt_data_donemler[responseJSON[i]];
            //    temp.AY_STR = months[mlt_data_donemler[responseJSON[i]].AY];
            //    temp.ORDER_VAL =parseInt(temp.YIL + "" + (temp.AY < 10 ? ("0" + temp.AY) : temp.AY));
            selected.donemlerInRange.push(temp);
            // selected.donemlerIds.push(responseJSON[i]);
        }
        fillDonemlerSelector();
    });
}

function initFields(lsData) {

    loaderOnDonemler();
    getDonemler().done(function(responseJSON) {
        fillDataDonemler(responseJSON);
        mlt_data_donemlerArr = responseJSON;
        generateValsSlider();
        createDonemlerSlider(lsData);
        getDonemIds(selected.donemlerSliderPoints).done(function(responseJSON2) {
            selected.donemlerInRange = new Array();
            for (var i = 0; i < responseJSON2.length; i++) {
                // mlt_data_donemler[responseJSON2[i]].AY_STR = months[mlt_data_donemler[responseJSON2[i]].AY];
                selected.donemlerInRange.push(mlt_data_donemler[responseJSON2[i]]);
                // if(i<=2){
                //     selected.donemlerIds.push(responseJSON2[i]);
                // }
            }
            initDonemlerSelector(lsData);
        });
    });


    if (selected.bankalarIds.length > 0) {
        for (var i = 0; i < selected.bankalarIds.length; i++) {
            selected.bankalar.push(mlt_data_bankalar[selected.bankalarIds[i]]);
        }
    }

}

function initFromLocalStorage() {

}


function initFilterDependedFields() {
    loaderOnFilterPanel(panelIds.maliTablolar);
    loaderOnFilterPanel(panelIds.bankalar);
    loaderOnFilterPanel(panelIds.bankaGruplari);

    getParameters(selected.donemlerIds, selected.bankalarIds).done(function(responseJSON) {
        for (var i = 0; i < responseJSON.length; i++) {
            responseJSON[i]["TR_ADI"] = currentLanguage == "tr" ? responseJSON[i].TR_ADI : (responseJSON[i].ENG_ADI ? responseJSON[i].ENG_ADI : responseJSON[i].TR_ADI);
        }
        responseJSON.sortAlphabetically("TR_ADI");
        loaderOffFilterPanel(panelIds.maliTablolar);
        fillDataMaliTablolar(responseJSON);
        maliTablolarCreate(responseJSON);

    });

    getBankGroups(selected.donemlerIds, selected.maliTablolarArr).done(function(responseJSON) {
        for (var i = 0; i < responseJSON.length; i++) {
            responseJSON[i]["TR_ADI"] = currentLanguage == "tr" ? responseJSON[i].TR_ADI : (responseJSON[i].ENG_ADI ? responseJSON[i].ENG_ADI : responseJSON[i].TR_ADI);
        }
        responseJSON.sortAlphabetically("TR_ADI");
        bankaGruplariCreate(responseJSON);
        loaderOffFilterPanel(panelIds.bankaGruplari);
    });

    getBanks(selected.donemlerIds, selected.maliTablolarArr).done(function(responseJSON) {
        for (var i = 0; i < responseJSON.length; i++) {
            responseJSON[i]["TR_ADI"] = currentLanguage == "tr" ? responseJSON[i].TR_ADI : (responseJSON[i].ENG_ADI ? responseJSON[i].ENG_ADI : responseJSON[i].TR_ADI);
        }
        responseJSON.sortAlphabetically("TR_ADI");
        bankalarCreate(responseJSON);
        loaderOffFilterPanel(panelIds.bankalar);
    });

}

function isEmpty(obj) {
    for (var key in obj) {
        if (obj.hasOwnProperty(key))
            return false;
    }
    return true;
}


function assignMouseEvents() {

    jQuery(".mouseleave-trigger").mouseleave(function() {
        var name = jQuery(this).attr("data-name");

        if (name == 'maliTablolar' && hasChange.maliTablolar == true) {
            reloadBankalar();
            hasChange.maliTablolar = false;
        }
        if (name == 'donemler' && hasChange.donemler == true) {
            reloadMaliTablolar();
            reloadBankalar();
            hasChange.donemler = false;
        }
        if (name == 'bankalar' && hasChange.bankalar == true) {
            // reloadMaliTablolar();
            hasChange.bankalar = false;
        }
        if (name == 'bankaGruplari' && hasChange.bankaGruplari == true) {
            //..
            hasChange.bankaGruplari = false;
        }

        if (name == 'filterBasket') {
            if (hasChange.donemler == true) {
                reloadMaliTablolar();
                reloadBankalar();
            } else if (hasChange.maliTablolar == true) {
                reloadBankalar();
            }
            hasChange.maliTablolar = false;
            hasChange.donemler = false;
        }
    });
}

function mobileRefreshNodes(nodeName) {
    if (nodeName == 'maliTablolar' && mobileRefresh.maliTablolar == true) {
        reloadMaliTablolar();
        mobileRefresh.maliTablolar = false;
    }
    if (nodeName == 'bankalar' && mobileRefresh.bankalar == true) {
        reloadBankalar();
        mobileRefresh.bankalar = false;
    }
}

function reloadMaliTablolar() {
    loaderOnFilterPanel(panelIds.maliTablolar);
    getParameters(selected.donemlerIds, selected.bankalarIds).done(function(responseJSON) {
        responseJSON.sortAlphabetically("TR_ADI");
        maliTablolarRefresh(responseJSON);
        fillDataMaliTablolar(responseJSON);
        setTimeout(loaderOffFilterPanel(panelIds.maliTablolar), 100);
        clearMissingProps(props_maliTablolar, responseJSON, "UNIQUE_KEY");
        lsSet("mlt_props_maliTablolar", props_maliTablolar);
        filterBasketHandler(0, "TR_ADI");
        setNodes_visual(dx_maliTablolar, props_maliTablolar);

    });
}

function reloadBankalar() {
    loaderOnFilterPanel(panelIds.bankalar);
    getBanks(selected.donemlerIds, selected.maliTablolarArr).done(function(responseJSON) {
        responseJSON.sortAlphabetically("TR_ADI");
        bankalarRefresh(responseJSON);
        loaderOffFilterPanel(panelIds.bankalar);
    });
}

function reloadBankaGruplari() {
    loaderOnFilterPanel(panelIds.bankaGruplari);
    getBankGroups(selected.donemlerIds, selected.maliTablolarArr).done(function(responseJSON) {
        responseJSON.sortAlphabetically("TR_ADI");
        bankaGruplariRefresh(responseJSON);
        loaderOffFilterPanel(panelIds.bankaGruplari);
    });
}


function clearMissingProps(prop_obj, responseArr, primaryField) {
    var obj = prop_obj.selectedItems;
    for (var key in obj) {
        if (obj.hasOwnProperty(key)) {
            if (obj[key]) {
                if (!responseArr.containsVal(primaryField, key)) {
                    obj[key] = false;
                }
            }
        }
    }
}

function templateControl() {
    var templateObj = lsGet('template');
    if (templateObj) {
        if (templateObj.donems != undefined && templateObj.bankas != undefined &&
            templateObj.grups != undefined && templateObj.tablos != undefined &&
            templateObj.selected != undefined && templateObj.reportType != undefined &&
            templateObj.birimVal != undefined) {
            if (parseInt(templateObj.reportType) < 3) {
                selected.bankalarIds = templateObj.bankas;
                selected.bankalar = new Array();
                for (var i = 0; i < selected.bankalarIds.length; i++) {
                    selected.bankalar.push(mlt_data_bankalar[selected.bankalarIds[i]]);
                }

                selected.donemlerIds = templateObj.donems;
                var tempDonems = selected.donemlerIds.findMax("YIL");
                var maxDonem = mlt_data_donemler[selected.donemlerIds[0]];

                selected.donemlerSliderPoints = new Array();
                var sliderPoint = { start: ("1/" + (maxDonem.YIL - 1)), end: "12/" + maxDonem.YIL };
                selected.donemlerSliderPoints.push(sliderPoint);

                props_maliTablolar = {};
                props_maliTablolar.selectedItems = {};
                for (var i = 0; i < templateObj.tablos.length; i++) {
                    props_maliTablolar.selectedItems[templateObj.tablos[i].UNIQUE_KEY] = true;
                }
                props_maliTablolar.expandedItems = {};

                props_bankaGruplari = {};
                props_bankaGruplari.selectedItems = {};
                for (var i = 0; i < templateObj.grups.length; i++) {
                    props_bankaGruplari.selectedItems[templateObj.grups[i]] = true;
                }
                props_bankaGruplari.expandedItems = {};

                selected.TOPLAM = templateObj.selected.TOPLAM;
                selected.YP = templateObj.selected.YP;
                selected.TP = templateObj.selected.TP;
                selected.birim = parseInt(templateObj.birimVal);
                lsSet("template", {});
                return true;
            }
        }
    }

    return false;
}