var dxBirimSelector, dxTPSelector, dxYPSelector, dxTutarSelector, removeAllPopup;

var removeAllDialogTemplate = "<div class='dialog-text-container'>" +
    "<span class='dialog-text'></span>" +
    "<div class='dialog-operations'> <div id='removeApply'></div> <div id='removeCancel'></div> </div> " +
    "</div>";
//dil islemleri
jQuery(document).ready(function() {
    //dil islemleri
    createRemoveAllPopup();

    $(".filter-section #reportName").text(l("reportName"));
    $(".filter-section #period").text(l("period"));
    $(".filter-section #value").text(l("value"));
    $(".filter-section #unit").text(l("unit"));
    $("#clear-btn").text(l("clear"));
    $("#report-btn").text(l("getReport"));

    selected.decimal = ".";
    if (lsGet('kkb_selected') != null) {
        if (lsGet('kkb_selected').decimal == undefined) {
            lsSet("kkb_selected", selected);
        } else {
            selected.decimal = lsGet('kkb_selected').decimal;
        }
    } else {
        lsSet("kkb_selected", selected);
    }

    $("#fbasDecimalTitle").append(l("decimalSeparator"));

});

function filterBasketHandler(target, displayName) {
    jQuery(".filter-btn").addClass("active");
    jQuery("#report-btn").addClass("active");
    createBirimSelector();
    createDegerSelector();

    filterBasketDonemler();
    filterBasketKategoriler();
    //filterBasketRaporAdi();

    openFilterBasket();
}

function createBirimSelector() {

    selected.birim == undefined ? selected.birim = 1 : selected.birim = selected.birim;
    selected.PERSON == true ? selected.PERSON = true : selected.PERSON = false;

    var dotDecimal = [{ value: 1, text: "1 TL" },
        { value: 1000, text: "1.000 TL" },
        { value: 1000000, text: "1.000.000 TL" },
        { value: 1000000000, text: "1.000.000.000 TL" }
    ];

    var commaDecimal = [{ value: 1, text: "1 TL" },
        { value: 1000, text: "1,000 TL" },
        { value: 1000000, text: "1,000,000 TL" },
        { value: 1000000000, text: "1,000,000,000 TL" }
    ];

    dxDecimalSelector = $("#fbasDecimal").dxSelectBox({
        dataSource: [
            { value: ".", text: l("decimalComma") },
            { value: ",", text: l("decimalDot") }
        ],
        value: selected.decimal,
        valueExpr: "value",
        displayExpr: "text",
        onValueChanged: function(e) {
            selected.decimal = e.value;
            lsSet("kkb_selected", selected);
            if (e.value == ".") {
                dxBirimSelector.option("dataSource", dotDecimal);
            } else {
                dxBirimSelector.option("dataSource", commaDecimal);
            }
        }
    }).dxSelectBox("instance");

    dxBirimSelector = $("#fbasBirimler").dxSelectBox({
        dataSource: lsGet('kkb_selected').decimal == "." ? dotDecimal : commaDecimal,
        value: selected.birim,
        valueExpr: "value",
        displayExpr: "text",
        onValueChanged: function(e) {
            selected.birim = e.value;
            lsSet("kkb_selected", selected);
        }
    }).dxSelectBox("instance");
}

function createDegerSelector() {

    selected.PERSON == true ? selected.PERSON = true : selected.PERSON = false;
    selected.COUNT == true ? selected.COUNT = true : selected.COUNT = false;
    selected.AMOUNT == true ? selected.AMOUNT = true : selected.AMOUNT = false;

    dxTPSelector = $("#fbasPerson").dxCheckBox({
        text: l("person"),
        value: selected.PERSON,
        onValueChanged: function(e) {
            selected.PERSON = e.value;
            lsSet("kkb_selected", selected);
        }
    }).dxCheckBox("instance");

    dxYPSelector = $("#fbasCount").dxCheckBox({
        text: l("count"),
        value: selected.COUNT,
        onValueChanged: function(e) {
            selected.COUNT = e.value;
            lsSet("kkb_selected", selected);
        }
    }).dxCheckBox("instance");

    dxTutarSelector = $("#fbasAmount").dxCheckBox({
        text: l("amount"),
        value: selected.AMOUNT,
        onValueChanged: function(e) {
            selected.AMOUNT = e.value;
            lsSet("kkb_selected", selected);
        }
    }).dxCheckBox("instance");
}

function filterBasketDonemler() {
    innerHTML_donemler = '';
    if (selected.yillar.length > 0) {
        for (var i = 0; i < selected.yillar.length; i++) {
            innerHTML_donemler += '<li class="li-bubble"><span>' +
                selected.yillar[i].DONEM +
                "</span><div class='bubble-action' onclick='removeFromBasket_donemler(" + selected.yillar[i].DONEM + ")'><i class='fas fa-times'></i></div></li>";
            //cacheten gelecek
        }
    }
    jQuery("#fbasDonemler").html(innerHTML_donemler);
}

function filterBasketKategoriler() {
    innerHTML_raporAdi = '';
    var writedKategoriler = [];
    jQuery("#fbasRaporAdi").empty();
    //kategorisi olmayan raporlar icin
    if (selected.raporAdi.length > 0) {
        for (var i = 0; i < selected.raporAdi.length; i++) {
            if (selected.raporAdi[i].UK_KATEGORI == 0) {
                innerHTML_raporAdi += "<li id = '" + selected.raporAdi[i].UK_RAPOR + "'class='li-bubble-kkb'><span>" + (currentLanguage == "en" ? selected.raporAdi[i].RAPOR_ADI_EN : selected.raporAdi[i].RAPOR_ADI) + "</span><div class='btn-dx-select remove' title='Sil' onclick='removeFromBasket_raporAdi(" + selected.raporAdi[i].UK_RAPOR + ")'></div></li>";
            }
        }
    }


    if (selected.kategoriler.length > 0) {
        for (var i = 0; i < selected.kategoriler.length; i++) {
            if (!writedKategoriler.includes(selected.kategoriler[i].RAPOR_ADI)) {

                innerHTML_raporAdi += "<li id = '" + selected.kategoriler[i].UK_RAPOR + "'class='li-bubble-kkb'><span>" + (currentLanguage == "en" ? selected.kategoriler[i].RAPOR_ADI_EN : selected.kategoriler[i].RAPOR_ADI) + "</span><div class='btn-dx-select remove' title='Sil' onclick='removeFromBasket_raporAdi(" + selected.kategoriler[i].UK_RAPOR + ")'></div></li>";
                //innerHTML_raporAdi += ;
                writedKategoriler.push(selected.kategoriler[i].RAPOR_ADI);
            }

            var kategori = selected.kategoriler[i]["KATEGORI"];
            var kategoriEn = selected.kategoriler[i]["KATEGORI_EN"];
            if (selected.kategoriler[i]["ALT_KATEGORI_1"] && selected.kategoriler[i]["ALT_KATEGORI_1"] != "-") {
                kategori += " -> " + selected.kategoriler[i]["ALT_KATEGORI_1"];
            }
            if (selected.kategoriler[i]["ALT_KATEGORI_2"] && selected.kategoriler[i]["ALT_KATEGORI_2"] != "-") {
                kategori += " -> " + selected.kategoriler[i]["ALT_KATEGORI_2"];
            }
            if (selected.kategoriler[i]["ALT_KATEGORI_1_EN"] && selected.kategoriler[i]["ALT_KATEGORI_1_EN"] != "-") {
                kategoriEn += " -> " + selected.kategoriler[i]["ALT_KATEGORI_1_EN"];
            }
            if (selected.kategoriler[i]["ALT_KATEGORI_2_EN"] && selected.kategoriler[i]["ALT_KATEGORI_2_EN"] != "-") {
                kategoriEn += " -> " + selected.kategoriler[i]["ALT_KATEGORI_2_EN"];
            }

            innerHTML_raporAdi += "<div id = '" + selected.kategoriler[i].UK_KATEGORI + "'style='margin-left: 2em; margin-top: 5px; margin-bottom: 5px; position: relative;'>-" + (currentLanguage == "en" ? kategoriEn : kategori) + "<div class='btn-dx-select remove' title='Sil' style='position: absolute; right: 1em;' onclick='removeFromBasket_kategoriler(" + selected.kategoriler[i].UK_KATEGORI + ")'></div></div>";
            //innerHTML_raporAdi += "";
        }
    }
    jQuery("#fbasRaporAdi").html(innerHTML_raporAdi);
}

function filterBasketRaporAdi() {
    innerHTML_bankalar = '';
    if (selected.raporAdi.length > 0) {
        for (var i = 0; i < selected.raporAdi.length; i++) {
            innerHTML_bankalar += '<li class="li-bubble-kkb"><span>' + (currentLanguage == "en" ? selected.raporAdi[i].RAPOR_ADI_EN : selected.raporAdi[i].RAPOR_ADI) + '</span></li>';
            //cacheten gelecek
        }
    }
    jQuery("#fbasRaporAdi").html(innerHTML_bankalar);
}

function removeFromBasket_donemler(donem) {
    selected.yillar.removeValue("DONEM", donem);
    filterBasketHandler();

    var arr = objYillar.dx_element.option("selectedItems");
    var itemToRemove;
    for (var i = 0; i < arr.length; i++) {
        if (arr[i].DONEM == donem) {
            itemToRemove = arr[i];
        }
    }
    objYillar.dx_element.unselectItem(itemToRemove);
    lsSet("kkb_selected", selected);
}

function removeFromBasket_raporAdi(raporId) {
    selected.kategoriler.removeValue("UK_RAPOR", raporId);
    selected.raporAdi.removeValue("UK_RAPOR", raporId);
    filterBasketHandler();

    var arr = objRaporAdi.dx_element.option("selectedItems");
    var itemToRemove;
    for (var i = 0; i < arr.length; i++) {
        if (arr[i].UK_RAPOR == raporId) {
            itemToRemove = arr[i];
        }
    }
    objRaporAdi.dx_element.unselectItem(itemToRemove);

    var arr = objKategoriler.dx_element.option("selectedItems");
    var itemToRemove;
    for (var i = 0; i < arr.length; i++) {
        if (arr[i].UK_RAPOR == raporId) {
            itemToRemove = arr[i];
        }
    }
    objKategoriler.dx_element.unselectItem(itemToRemove);
    lsSet("kkb_selected", selected);
}

function removeFromBasket_kategoriler(kategoriId) {
    selected.kategoriler.removeValue("UK_KATEGORI", kategoriId);
    filterBasketHandler();

    var nodes = objKategoriler.dx_element.getNodes();
    for (var i = 0; i < nodes.length; i++) {
        if (nodes[i].items && nodes[i].items.length > 0) {
            removeFromBasket_kategorilerChildren(nodes[i].items, kategoriId);
        }
        if (nodes[i].itemData.UK_KATEGORI == kategoriId) {
            objKategoriler.dx_element.unselectItem(nodes[i].key);
        }
    }

    /*var arr = objKategoriler.dx_element.option("selectedItems");
    var itemToRemove;
    for (var i = 0; i < arr.length; i++) {
        if (arr[i].UK_KATEGORI == kategoriId) {
            itemToRemove = arr[i];
        }
    }
    objKategoriler.dx_element.unselectItem(itemToRemove);*/
    lsSet("kkb_selected", selected);
}


function removeFromBasket_kategorilerChildren(nodes, kategoriId) {
    for (var i = 0; i < nodes.length; i++) {
        if (nodes[i].items && nodes[i].items.length > 0) {
            removeFromBasket_kategorilerChildren(nodes[i].items, kategoriId);
        }
        if (nodes[i].itemData.UK_KATEGORI == kategoriId) {
            objKategoriler.dx_element.unselectItem(nodes[i].key);
        }
    }
}

function revertBasket() {
    closeFilterBasket();
}


function clearKategoriler() {
    jQuery('#fbasKategoriler').html('');
}

function clearDonemler() {
    jQuery('#fbasDonemler').html('');
    selected.yillar = [];
    objYillar.dx_element.unselectAll();
    lsSet("kkb_selected", selected);
}

function clearRaporAdi() {
    jQuery('#fbasRaporAdi').html('');
    selected.raporAdi = [];
    selected.kategoriler = [];
    try {
        objKategoriler.dx_element.unselectAll();
    } catch (e) {

    }
    objRaporAdi.dx_element.unselectAll();
    lsSet("kkb_selected", selected);
}

function removeAll() {
    clearRaporAdi();
    clearDonemler();
    lsSet("kkb_selected", selected);
}

function showRemoveAllPopup(removeMode) {
    currentRemoveMode = removeMode;
    removeAllPopup.show();
}

function createRemoveAllPopup() {
    popupOptions = {
        width: "auto",
        height: "auto",
        contentTemplate: function() {
            var template = $(removeAllDialogTemplate);
            template.find(".dialog-text").text(l("clearFilterMessage"));
            return template;
        },
        showTitle: true,
        title: l("clearFilter"),
        visible: false,
        dragEnabled: false,
        closeOnOutsideClick: true,
        onContentReady: function() {
            $("#removeApply").dxButton({
                text: l("confirm"),
                type: "success",
                onClick: function() {
                    removeAll();
                    removeAllPopup.hide();
                    toastr.success(l("selectedFiltersCleared"));
                }
            });
            $("#removeCancel").dxButton({
                text: l("cancel"),
                onClick: function() {
                    removeAllPopup.hide();
                }
            });
        }
    };

    if (removeAllPopup) {
        $(".popup").remove();
    }
    var popupContainer = $("<div />")
        .addClass("popup")
        .appendTo($("#removeAllPopup"));

    removeAllPopup = popupContainer.dxPopup(popupOptions).dxPopup("instance");


    // popup.show();
}