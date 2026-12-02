var screenWidth = (jQuery(window).width());
var dashboardNames = [];
var isUserAdmin = null;
var pivotCase = {};
var selectChartValue = {};
jQuery(document).ready(function() {
    if (localStorage.getItem('userId')) {
        if (isUserAdmin === null) {

            getUserAdminStatus(localStorage.getItem('userId')).done(function(responseJSON) {
                if (responseJSON.status >= 200 && responseJSON.status < 300) {

                    isUserAdmin = responseJSON.data[0].items[0]._source.role;
                    getDashboardNames();
                } else {
                    DevExpress.ui.notify(responseJSON.message, "error", 1000);
                }
            });
        } else {
            getDashboardNames();
        }

        $(".btn-addDash").show();
    } else {

        getDashboardNames("");
    }


});


function showResults(type) {
    if (tour) { tour.end(); }
    var hidePopup = true;
    addWidgetType = type;
    if (type == "pivot") {
        hidePopup = showPivotResults(type);
    } else if (type == "piechart") {
        hidePopup = showPieResults(type);
    } else if (type == "donut") {
        hidePopup = showPieResults(type);
    } else if (type == "linechart" || type == "stepline" || type == "spline") {
        hidePopup = showLineResults(type);
    } else if (type == "area" || type == "steparea" || type == "splinareae") {
        hidePopup = showLineResults(type);
    } else if (type == "bar" || type == "column") {
        hidePopup = showLineResults(type);
    } else if (type == "map") {
        hidePopup = showMapResults(type);
    }
    return hidePopup;
}

function showPivotResults(type) {

    birimVal = selected.birim;
    var returnBack = false;
    if (selected.kategoriler.length == 0) {
        if (selected.raporAdi.length == 0) {
            toastr.warning(l("selectKategoriWarning"));
            returnBack = true;
        }

    }

    if (selected.yillar.length == 0) {
        toastr.warning(l("selectPeriodWarning"));
        returnBack = true;
    }

    if (!(selected.PERSON || selected.COUNT || selected.AMOUNT)) {
        toastr.warning(l("selectValueTypeWarning"));
        returnBack = true;
    }

    // if (selected.raporAdi.length == 0) {
    //     toastr.warning('Lütfen rapor adi seçiniz.');
    //     returnBack = true;
    // }

    if (returnBack) {
        return false;
    }

    setTimeout(function() {
        openResultsPanel(true, false);

        getReport(type);
    }, 100);

    return true;
}

function showPieResults(type) {

    var returnBack = false;

    if (type != "donut") {

        if (selectChartValue.paramKategoriler && selectChartValue.paramKategoriler.length > 1) {
            if (selectChartValue.paramYillar.lengthReal() > 1) {
                toastr.warning(l("tooManyYearSelectError"));
                returnBack = true;
            }
        }

        if (selectChartValue.paramYillar.lengthReal() > 1) {
            if (selectChartValue.paramKategoriler && selectChartValue.paramKategoriler.length > 1) {
                toastr.warning(l("tooManyCategorySelectError"));
                returnBack = true;
            }
        }
    }

    if (selectChartValue.paramRaporAdlari.length == 0) {
        toastr.warning(l("selectReportNameWarning"));
        returnBack = true;
    }

    if (selectChartValue.paramYillar.length == 0) {
        toastr.warning(l("selectPeriodWarning"));
        returnBack = true;
    }

    if (returnBack) {
        return false;
    }

    setTimeout(function() {
        getReport(type);
    }, 100);

    return true;

}

function showLineResults(type) {

    var returnBack = false;

    if (selectChartValue.paramKategoriler &&
        selectChartValue.paramKategoriler.length == 0) {
        toastr.warning(l("selectKategoriWarning"));
        returnBack = true;
    }

    if (selectChartValue.paramYillar.length == 0) {
        toastr.warning(l("selectPeriodWarning"));
        returnBack = true;
    }

    // if (selectChartValue.paramRaporAdlari.length == 0) {
    //     toastr.warning('Lütfen rapor adı seçiniz.');
    //     returnBack = true;
    // }

    if (returnBack) {
        return false;
    }

    setTimeout(function() {

        getReport(type);
    }, 100);

    return true;

}

function showMapResults(type) {

    var returnBack = false;

    if (selectChartValue.paramKategoriler &&
        selectChartValue.paramKategoriler.length == 0) {
        toastr.warning(l("selectKategoriWarning"));
        returnBack = true;
    }

    if (selectChartValue.paramYillar.length == 0) {
        toastr.warning(l("selectPeriodWarning"));
        returnBack = true;
    }

    // if (selectChartValue.paramRaporAdlari.length == 0) {
    //     toastr.warning('Lütfen rapor adı seçiniz.');
    //     returnBack = true;
    // }

    if (returnBack) {
        return false;
    }

    setTimeout(function() {

        getReport(type);
    }, 100);

    return true;

}

function getReport(type) {
    var kategoriler, yillar, raporAdlari;
    if (type != "pivot") {
        prKategoriler = selectChartValue.paramKategoriler;
        prYillar = selectChartValue.paramYillar;
        prRaporAdlari = [selectChartValue.paramRaporAdlari];
    } else {
        kategoriler = selected.kategoriler;
        yillar = selected.yillar;
        raporAdlari = selected.raporAdi;
        getSystemParam("PIVOT_CELL_SIZE").done(function(responseJSON) {
            if (responseJSON.status >= 200 && responseJSON.status < 300) {

                limit = parseInt(responseJSON.data[0].value);
                console.log("Deniz ", limit);
                var raporAdlariLength = raporAdlari.length;
                if (raporAdlari.length == 0) {
                    raporAdlariLength = 1;
                }
                if (yillar.length * kategoriler.length * raporAdlariLength > limit) {

                    toastr.warning(l("exceedLimit"));
                    fpLoaderOff();
                    closeResults();
                    return;
                }

            } else {
                DevExpress.ui.notify(responseJSON.message, "error", 1000);
            }

        });

        var prYillar = yillar.produceSubArray("DONEM");
        var prKategoriler = kategoriler.produceSubArray("UK_KATEGORI");
        var prRaporAdlari = raporAdlari.produceSubArray("UK_RAPOR");
    }

    prRaporAdlariObjs = prRaporAdlari.expandArrayWithKey("reportname");


    var data = {
        'donems': JSON.stringify([]),
        'bankas': JSON.stringify(prKategoriler),
        'tablos': JSON.stringify(prRaporAdlariObjs),
        'kkb_terms': JSON.stringify(prYillar),
        'grups': JSON.stringify([]),
        'olcum': selectChartValue.olcum,
        'chartId': 4,
        'reportType': 4,
        'birimVal': birimVal,
        'pivotIndex': 0,
        'decimal': selected.decimal,
        'selected': JSON.stringify({
            PERSON: selected.PERSON,
            COUNT: selected.COUNT,
            AMOUNT: selected.AMOUNT
        })
    };
    $.ajax({
        type: 'POST',
        dataType: 'json',
        url: tomcatEndPoint + type + '/' + new Date().getTime(),
        data: data,
        complete: function(q) {

            if (type == "pivot") {
                $('#pivotContainer').html(q.responseText);
            } else {
                $('#resultsChart').html(q.responseText);
                jQuery("#resultChart").addClass("active");
            }
        }
    });

}


function createChartPopup() {
    var chartSettings = $("#popup").dxPopup({
        title: l("chartSettings"),
        visible: true,
        showCloseButton: true,
        width: isMobile() ? getScreenW() : function() { return $(window).width() * 0.4; },
        height: isMobile() ? '100vh' : 'auto',
        contentTemplate: function(e) {

            var chartNames = [{
                "KEY": "linechart",
                "VALUE": l("lineVariants")
            }, {
                "KEY": "area",
                "VALUE": l("areaVariants")
            }, {
                "KEY": "bar",
                "VALUE": l("barVariants")
            }, {
                "KEY": "piechart",
                "VALUE": l("piechart")
            }, {
                "KEY": "donut",
                "VALUE": l("donut")
            }];

            var formData = ssGet("kkbChartSettings");

            var kategoriler = [],
                raporAdlari = [];

            for (var i = 0; i < selected.kategoriler.length; i++) {
                raporAdlari.addUniqueByKey("UK_RAPOR", selected.kategoriler[i]);
            }
            for (var i = 0; i < selected.raporAdi.length; i++) {
                raporAdlari.addUniqueByKey("UK_RAPOR", selected.raporAdi[i]);
            }

            var chartSettingsForm;
            var formElement = jQuery("<div id='chartSettingsForm'>");
            e.append(formElement);
            chartSettingsForm = formElement.dxForm({
                labelLocation: "left",
                items: [{
                        dataField: "raporAdlari",
                        label: { text: l("reportNames") },
                        editorType: "dxSelectBox",
                        editorOptions: {
                            dataSource: raporAdlari,
                            displayExpr: currentLanguage == "en" ? "RAPOR_ADI_EN" : "RAPOR_ADI",
                            valueExpr: "UK_RAPOR",
                            //width: "300px",
                            searchEnabled: true

                        }
                    },
                    {
                        dataField: "kategoriler",
                        label: { text: l("categories") },
                        editorType: "dxTagBox",
                        editorOptions: {
                            dataSource: kategoriler,
                            multiline: true,
                            height: "100px",
                            displayExpr: currentLanguage == "en" ? "KATEGORI_EN" : "KATEGORI",
                            valueExpr: "UK_KATEGORI",
                            //width: "300px",
                            showSelectionControls: true,
                            searchEnabled: true,
                            onSelectionChanged: function(e) {
                                if (e.component.field()[0].value) {
                                    e.component.field()[0].value = null;
                                    e.component.close();
                                }
                            },
                            itemTemplate: function(itemData) {
                                var element = $("<div>");
                                var kategoriField = currentLanguage == "en" ? "KATEGORI_EN" : "KATEGORI";
                                var altKategori1Field = currentLanguage == "en" ? "ALT_KATEGORI_1_EN" : "ALT_KATEGORI_1";
                                var altKategori2Field = currentLanguage == "en" ? "ALT_KATEGORI_2_EN" : "ALT_KATEGORI_2";
                                var text = itemData[kategoriField];
                                if (itemData[altKategori1Field] && itemData[altKategori1Field] != "-" && itemData[altKategori1Field] != "") {
                                    text += " -> " + itemData[altKategori1Field];
                                }
                                if (itemData[altKategori2Field] && itemData[altKategori2Field] != "-" && itemData[altKategori2Field] != "") {
                                    text += " -> " + itemData[altKategori2Field];
                                }
                                element.text(text).attr("title", text);
                                return element;
                            }
                        }
                    },
                    {
                        dataField: "yillar",
                        label: { text: l("period") },
                        editorType: "dxTagBox",
                        editorOptions: {
                            dataSource: selected.yillar,
                            multiline: true,
                            height: "100px",
                            //width: "300px",
                            displayExpr: "DONEM",
                            valueExpr: "DONEM",
                            showSelectionControls: true,
                            searchEnabled: true,
                            onSelectionChanged: function(e) {
                                if (e.component.field()[0].value) {
                                    e.component.field()[0].value = null;
                                    e.component.close();
                                }
                            }
                        },
                        validationRules: [{
                            type: "required",
                            message: l("periodRequired")
                        }]
                    }, {
                        dataField: "olcum",
                        label: { text: l("measure") },
                        editorType: "dxSelectBox",
                        editorOptions: {
                            dataSource: [{ "KEY": "TEKIL_KISI_SAYISI", "VALUE": l("person") }, { "KEY": "ADET", "VALUE": l("count") }, { "KEY": "TUTAR", "VALUE": l("amount") }, ],
                            displayExpr: "VALUE",
                            valueExpr: "KEY",
                            //width: "300px"
                        },
                        validationRules: [{
                            type: "required",
                            message: l("measureRequired")
                        }]
                    },
                    {
                        dataField: "type",
                        label: { text: l("chartType") },
                        editorType: "dxSelectBox",
                        editorOptions: {
                            dataSource: chartNames,
                            displayExpr: "VALUE",
                            valueExpr: "KEY",
                            //width: "300px"
                        },
                        validationRules: [{
                            type: "required",
                            message: l("chartTypeRequired")
                        }]
                    },
                    {
                        itemType: "button",
                        horizontalAlignment: "left",
                        buttonOptions: {
                            text: l("save"),
                            type: "success",
                            useSubmitBehavior: false,
                            onClick: function(e) {
                                var validation = chartSettingsForm.validate();
                                if (validation.isValid) {
                                    var formData = chartSettingsForm.option("formData");
                                    selectChartValue.paramRaporAdlari = formData.raporAdlari;
                                    selectChartValue.paramKategoriler = formData.kategoriler;
                                    selectChartValue.paramYillar = formData.yillar;
                                    selectChartValue.type = formData.type;
                                    selectChartValue.olcum = formData.olcum;
                                    if (showResults(selectChartValue.type)) {
                                        chartSettings.hide();
                                    }
                                }
                            }
                        }
                    }
                ],
                onFieldDataChanged: function(e) {
                    ssSet("kkbChartSettings", e.component.option("formData"));


                    if (e.dataField == "raporAdlari" && e.value) {
                        var kategoriler = [];
                        for (var i = 0; i < selected.kategoriler.length; i++) {
                            if (selected.kategoriler[i].UK_RAPOR == e.value) {
                                kategoriler.push(selected.kategoriler[i]);
                            }
                        }
                        e.component.getEditor("kategoriler").option("value", null);
                        e.component.getEditor("kategoriler").option("dataSource", kategoriler);
                    }

                }
            }).dxForm("instance");
            if (formData) {
                chartSettingsForm.option("formData", formData);
            }
        },
    }).dxPopup("instance");
}


function activeToggle(element, index, callback) {
    pivotCase.single = false;
    eventHost.fire("pivotTabChangedEvent", index);
    jQuery(".toggle-selector").css("display", "block");
    jQuery(".toggle-fire", jQuery(element)).removeClass("active");
    jQuery(jQuery(".toggle-fire", jQuery(element)).get(index)).addClass("active");
    jQuery(".toggle-content", jQuery(element)).removeClass("active");
    jQuery(jQuery(".toggle-content", jQuery(element)).get(index)).addClass("active");
}

function showOnlyOneToggle(element, index) {
    pivotCase.single = true;
    pivotCase.singleId = index;
    eventHost.fire("pivotTabChangedEvent", index);
    jQuery(".toggle-selector").css("display", "none");
    jQuery(".toggle-content", jQuery(element)).removeClass("active");
    jQuery(jQuery(".toggle-content", jQuery(element)).get(index)).addClass("active");
}

function getDashboardNames(id) {

    //Kullanıcı admin ise hepsi değil ise sadece kendi dashbord'ları görüntülenecek
    if (id && id == "") {

        return;
    }

    /*Test Data */
    var uid = localStorage.getItem("userId");
    var isAdmin = isUserAdmin;
    /*Test Data */

    if (!uid) {

        return;
    }

    getUserDashboards(uid, isAdmin).done(function(responseJSON) {
        if (responseJSON.status >= 200 && responseJSON.status < 300) {
            var data = responseJSON.data;
            for (var i = 0; data[0] && i < data[0].items.length; i++) {

                dashboardNames.push({ "id": data[0].items[i]._id, "name": data[0].items[i]._source.name });
            }
        } else {
            DevExpress.ui.notify(responseJSON.message, "error", 1000);
        }
    });
}



function closeResults() {
    jQuery("#exportData").removeClass("active");
    jQuery("#exportData2").removeClass("active");
    $("#pivotBanka4").dxPivotGrid("instance").getFieldChooserPopup().hide();
    jQuery("body").removeClass("body-add-for-resultspanel");
    localStorage.removeItem("4" + "-pivotgrid-storing");

}

function closeChart() {
    jQuery('#resultsChart').innerHTML = "";
    jQuery('#resultChart').removeClass('active');
    // activeToggle("#exportData", 0);

}

function openResultsPanel(showChart1, showChart2) {
    jQuery("#exportData").addClass("active");
    jQuery("body").addClass("body-add-for-resultspanel");
    if (showChart1 == true && showChart2 == true) {
        activeToggle("#exportData", 0);
    } else if (showChart1) {
        showOnlyOneToggle("#exportData", 0);
    } else {
        showOnlyOneToggle("#exportData", 1);
    }
}


function fpLoaderOn() {
    jQuery("#fpLoader").addClass("active");
    jQuery("body").addClass("body-add-for-loader");
}

function fpLoaderOff() {
    jQuery("#fpLoader").removeClass("active");
    jQuery("body").removeClass("body-add-for-loader");
}