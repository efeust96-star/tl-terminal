var screenWidth = (jQuery(window).width());
var dashboardNames = [];
var isUserAdmin = null;
var pivotCase = {};
jQuery(document).ready(function() {
    createToggleEvents();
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
var parent2child_banka_grup;
var child2parent_banka_grup;
var birimVal = 1;
var pieChart1;
var pieChart2;
var addDashboardModal;

selectChartValue = {};
// var forBanks;
var maliTabloOrder = {};
var maliTabloOrderArr = [];
var addWidgetType = null;

function showResults(type, forBanks) {
    if (tour) { tour.end(); }
    addWidgetType = type;
    if (type == "pivot") {
        showPivotResults(type);
    } else if (type == "piechart") {
        showPieResults(type, forBanks);
    } else if (type == "donut") {
        showPieResults(type, forBanks);
    } else if (type == "linechart" || type == "stepline" || type == "spline") {
        showLineResults(type, forBanks);
    } else if (type == "area" || type == "steparea" || type == "splinareae") {
        showLineResults(type, forBanks);
    } else if (type == "bar" || type == "column") {
        showLineResults(type, forBanks);
    }
}

function createChartPopup() {

    var donemArr = [];
    for (i = 0; i < selected.donemlerIds.length; i++) {
        var donem = mlt_data_donemler[selected.donemlerIds[i]];
        donem.DONEM = donem.AY + " " + donem.YIL;
        donemArr.push(donem);
    }

    var forBanks;
    if (pivotCase.single) {
        if (pivotCase.singleId == 0) {
            forBanks = true;
        } else {
            forBanks = false;
        }
    } else {
        var id = $(".toggle-fire.active", $("#select-tab")).attr("data-id");
        if (id == 0) {
            forBanks = true;
        } else {
            forBanks = false;
        }
    }

    // var tabs = jQuery("#select-tab").children();
    // for (i=0;i<tabs.length;i++){
    // 	if(tabs[i].className.includes("active")){
    // 		if($(tabs[i]).attr("data-id")=="0"){
    // 			forBanks=true;
    // 		}
    // 		else if($(tabs[i]).attr("data-id")=="1"){
    // 			forBanks=false;
    // 		}
    // 	}
    // }

    var chartSettings = $("#popup").dxPopup({
        title: l("chartSettings"),
        visible: true,
        closeOnBackButton: true,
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

            var hierarchicalMali = [];
            hierarchicalMali = JSON.parse(JSON.stringify(selected.maliTablolarArr));

            for (var i = 0; i < hierarchicalMali.length; i++) {
                hierarchicalMali[i].TR_ADI = maliTabloCustomizeDeger(i) + " " + hierarchicalMali[i].TR_ADI;
            }


            var formData = ssGet("maliChartSettings" + (forBanks ? 1 : 2));

            var formElement = jQuery("<div id='chartSettingsForm'>");
            e.append(formElement);
            var chartSettingsForm = formElement.dxForm({
                labelLocation: "left",
                items: [{
                        dataField: "maliTablolarKey",
                        label: { text: l("maliTabloHeader") },
                        editorType: "dxSelectBox",
                        editorOptions: {
                            dataSource: hierarchicalMali,
                            displayExpr: "TR_ADI",
                            valueExpr: "UNIQUE_KEY",
                            width: isMobile() ? '80%' : '300px',
                            searchEnabled: true
                        },
                        validationRules: [{
                            type: "required",
                            message: l("maliTabloRequired")
                        }]
                    },
                    {
                        dataField: "bankaGruplariParams",
                        label: { text: l("bankaGrupHeader") },
                        editorType: "dxTagBox",
                        editorOptions: {
                            dataSource: selected.bankaGruplariArr,
                            multiline: true,
                            height: "100px",
                            displayExpr: currentLanguage == "en" ? "ENG_ADI" : "TR_ADI",
                            valueExpr: "GRUP_NO",
                            width: isMobile() ? '80%' : '300px',
                            showSelectionControls: true,
                            searchEnabled: true,
                            onSelectionChanged: function(e) {
                                if (e.component.field()[0].value) {
                                    e.component.field()[0].value = null;
                                    e.component.close();
                                }
                            }
                        },
                        /*visible: !forBanks,
                        validationRules: [{
                            type: "required",
                            message: l("bankGroupRequired")
                        }]*/
                    },
                    {
                        dataField: "bankalarIds",
                        label: { text: l("bankaHeader") },
                        editorType: "dxTagBox",
                        editorOptions: {
                            dataSource: selected.bankalar,
                            multiline: true,
                            height: "100px",
                            displayExpr: currentLanguage == "en" ? "ENG_ADI" : "TR_ADI",
                            valueExpr: "BANKA_KODU",
                            width: isMobile() ? '80%' : '300px',
                            showSelectionControls: true,
                            searchEnabled: true,
                            onSelectionChanged: function(e) {
                                if (e.component.field()[0].value) {
                                    e.component.field()[0].value = null;
                                    e.component.close();
                                }
                            }
                        },
                        /*visible: forBanks,
                        validationRules: [{
                            type: "required",
                            message: l("bankRequired")
                        }]*/
                    },
                    {
                        dataField: "donemlerIds",
                        label: { text: l("donemHeader") },
                        editorType: "dxTagBox",
                        editorOptions: {
                            dataSource: donemArr,
                            multiline: true,
                            height: "100px",
                            displayExpr: "DONEM",
                            valueExpr: "KEY",
                            width: isMobile() ? '80%' : '300px',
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
                    },
                    {
                        dataField: "olcum",
                        label: { text: l("measure") },
                        editorType: "dxSelectBox",
                        editorOptions: {
                            dataSource: [{ "KEY": "TP_DEGER", "VALUE": l("TP") },
                                { "KEY": "YP_DEGER", "VALUE": l("YP") },
                                { "KEY": "TOPLAM", "VALUE": l("total") },
                            ],
                            displayExpr: "VALUE",
                            valueExpr: "KEY",
                            width: isMobile() ? '80%' : '300px'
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
                            width: isMobile() ? '80%' : '300px'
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
                                    selectChartValue.maliTablolarArr = [selected.maliTablolarArr.getByKey("UNIQUE_KEY", { UNIQUE_KEY: formData.maliTablolarKey })];
                                    selectChartValue.donemlerIds = formData.donemlerIds;
                                    selectChartValue.bankalarIds = formData.bankalarIds;
                                    selectChartValue.bankaGruplariParams = formData.bankaGruplariParams;
                                    selectChartValue.type = formData.type;
                                    selectChartValue.olcum = formData.olcum;
                                    chartSettings.hide();
                                    showResults(selectChartValue.type, forBanks);
                                }
                            }
                        }
                    }
                ],
                onFieldDataChanged: function(e) {
                    ssSet("maliChartSettings" + (forBanks ? 1 : 2), e.component.option("formData"));
                }
            }).dxForm("instance");
            if (formData) {
                chartSettingsForm.option("formData", formData);
            }
        }
    }).dxPopup("instance");

}

function showPivotResults(type, forBanks) {

    birimVal = selected.birim;
    var returnBack = false;
    var showChart1 = false;
    var showChart2 = false;

    if (selected.maliTablolarArr.length == 0) {
        toastr.warning(l("selectMaliTabloWarning"));
        returnBack = true;
    }

    if (selected.donemlerIds.lengthReal() == 0) {
        toastr.warning(l("selectDonemWarning"));
        returnBack = true;
    }

    if (isEmpty(mlt_data_bankalar)) {
        toastr.warning(l("selectMaliTabloAltParamWarning"));
        returnBack = true;
    }

    if (!(selected.TP || selected.YP || selected.TOPLAM)) {
        toastr.warning(l("selectValueTypeWarning"));
        returnBack = true;
    }

    if (selected.bankaGruplariParams.length == 0) {
        if (selected.bankalarIds.length == 0) {
            toastr.warning(l("selectBankOrBankGroupWarning"));
            returnBack = true;
        } else {
            showChart1 = true;
        }
    } else {
        showChart2 = false;
        showChart1 = true;
        /*if (selected.bankalarIds.length > 0) {
            showChart1 = true;
        }*/
    }

    if (returnBack) {
        return;
    }
    openResultsPanel(showChart1, showChart2);


    var pivotIndex = showChart1 ? 0 : 1;

    if (showChart1) {
        getReport1(type, pivotIndex);
    }
    if (showChart2) {
        getReport2(type, pivotIndex);
    }
}


function showPieResults(type, forBanks) {

    var returnBack = false;
    if (selectChartValue.maliTablolarArr.length > 1) {
        toastr.warning(l("tooManyFinancialTableError"));
        returnBack = true;
    }
    if (type != "donut") {

        if (forBanks) {
            if (selectChartValue.bankalarIds.length > 1) {
                if (selectChartValue.donemlerIds.lengthReal() > 1) {
                    toastr.warning(l("tooManyPeriodError"));
                    returnBack = true;
                }
            }

            if (selectChartValue.donemlerIds.lengthReal() > 1) {
                if (selectChartValue.bankalarIds.length > 1) {
                    toastr.warning(l("tooManyBanksError"));
                    returnBack = true;
                }
            }
        } else {
            if (selectChartValue.bankaGruplariParams.length > 1) {
                if (selectChartValue.donemlerIds.lengthReal() > 1) {
                    toastr.warning(l("tooManyPeriodError"));
                    returnBack = true;
                }
            }

            if (selectChartValue.donemlerIds.lengthReal() > 1) {
                if (selectChartValue.bankaGruplariParams.length > 1) {
                    toastr.warning(l("tooManyBanksError"));
                    returnBack = true;
                }
            }
        }
    }

    if (selectChartValue.maliTablolarArr.length == 0) {
        toastr.warning(l("selectMaliTabloWarning"));
        returnBack = true;
    }

    if (selectChartValue.donemlerIds.lengthReal() == 0) {
        toastr.warning(l("selectDonemWarning"));
        returnBack = true;
    }

    if (isEmpty(mlt_data_bankalar)) {
        toastr.warning(l("selectMaliTabloAltParamWarning"));
        returnBack = true;
    }

    if (!forBanks && selectChartValue.bankaGruplariParams != undefined) {
        if (selectChartValue.bankaGruplariParams.length <= 0) {
            toastr.warning(l("selectBankGroupWarning"));
            returnBack = true;
        }
    } else if (forBanks && selectChartValue.bankalarIds != undefined) {
        if (selectChartValue.bankalarIds.length <= 0) {
            toastr.warning(l("selectBankWarning"));
            returnBack = true;
        }
    }

    if (returnBack) {
        return;
    }

    if (forBanks) {
        getReport1(type);
    } else {
        getReport2(type);
    }

}

function showLineResults(type, forBanks) {

    var returnBack = false;

    if (selectChartValue.maliTablolarArr.length == 0) {
        toastr.warning(l("selectMaliTabloWarning"));
        returnBack = true;
    }

    if (selectChartValue.donemlerIds.lengthReal() == 0) {
        toastr.warning(l("selectDonemWarning"));
        returnBack = true;
    }

    if (isEmpty(mlt_data_bankalar)) {
        toastr.warning(l("selectMaliTabloAltParamWarning"));
        returnBack = true;
    }

    if (!selectChartValue.bankaGruplariParams || selectChartValue.bankaGruplariParams.length == 0) {
        if (selectChartValue.bankalarIds.length == 0) {
            toastr.warning(l("selectBankOrBankGroupWarning"));
            returnBack = true;
        }
    }

    if (returnBack) {
        return;
    }

    if (forBanks) {
        getReport1(type);
    } else {
        getReport2(type);
    }

}

function showExcelDownload(donems, tablos, bankas, grups) {
    var excelDialog = DevExpress.ui.dialog.custom({
        title: l("downloadExcelTitle"),
        message: l("downloadExcelMessage"),
        buttons: [{
                text: l("download"),
                type: "danger",
                onClick: function(e) {
                    fpLoaderOn();
                    var data = {
                        'donemler': donems,
                        'bankalar': bankas,
                        'maliTablolar': tablos.produceSubArray("UNIQUE_KEY"),
                        'bankaGruplari': grups,
                        'grups': [],
                        'olcum': selectChartValue.olcum,
                        'kkb_terms': [],
                        //'fields': JSON.stringify(getPivotFields()),
                        'chartId': 1,
                        'reportType': 1,
                        'birimVal': birimVal,
                        'decimal': selected.decimal,
                        'selected': {
                            TP: selected.TP,
                            YP: selected.YP,
                            TOPLAM: selected.TOPLAM
                        }
                    };
                    jQuery.ajax(jQuery.extend({}, {
                        url: baseEndPoint + 'getExcel',
                        data: JSON.stringify(data),
                        dataType: 'binary',
                        contentType: "application/json",
                        headers: {
                            "LANG": currentLanguage
                        },
                        xhrFields: {
                            responseType: 'blob'
                        },
                        success: function(data) {

                            var blob = data;
                            if (window.navigator.msSaveOrOpenBlob) {
                                window.navigator.msSaveBlob(blob, fileName);
                            } else {
                                var downloadLink = window.document.createElement('a');
                                // var contentTypeHeader = request.getResponseHeader("Content-Type");
                                downloadLink.href = window.URL.createObjectURL(new Blob([blob], { type: "octet-stream" }));
                                downloadLink.download = "Pivot.xlsx";
                                document.body.appendChild(downloadLink);
                                downloadLink.click();
                                document.body.removeChild(downloadLink);
                            }

                            fpLoaderOff();
                        },
                        error: function(e) {
                            toastr.warning(l('downloadError'));
                            fpLoaderOff();
                        },
                        // headers: {
                        //     'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8'
                        // },
                        type: "POST"
                    }));
                },
            },
            {
                text: l("cancel"),
                onClick: function(e) {
                    excelDialog.hide();
                },
            },
        ]
    });

    excelDialog.show();
}

function getReport1(type, pivotIndex) {
    if (type != "pivot") {
        var donems = selectChartValue.donemlerIds;
        var tablos = selectChartValue.maliTablolarArr;
        var bankas = selectChartValue.bankalarIds;
        var grups = selectChartValue.bankaGruplariParams;
    } else {
        var donems = selected.donemlerIds;
        var tablos = selected.maliTablolarArr;
        var bankas = selected.bankalarIds;
        var grups = selected.bankaGruplariParams;
        var limit;
        var maxLimit;
        var excelDownloading = false;
        getSystemParam("PIVOT_CELL_SIZE").done(function(responseJSON) {
            if (responseJSON.status >= 200 && responseJSON.status < 300) {

                limit = parseInt(responseJSON.data[0].value);
                getSystemParam("PIVOT_MAX_CELL_SIZE").done(function(responseJSON) {
                    if (responseJSON.status >= 200 && responseJSON.status < 300) {

                        maxLimit = parseInt(responseJSON.data[0].value);

                        if (bankas.length * tablos.length * donems.length > limit) {
                            if (bankas.length * tablos.length * donems.length > maxLimit) {
                                toastr.warning(l('exceedLimit'));
                                fpLoaderOff();
                                closeResults();
                                return;
                            } else {
                                showExcelDownload(donems, tablos, bankas, grups);
                                excelDownloading = true;
                            }

                            closeResults();


                            return;
                        }
                    } else {
                        DevExpress.ui.notify(responseJSON.message, "error", 1000);
                    }

                });
            } else {
                DevExpress.ui.notify(responseJSON.message, "error", 1000);
            }

        });


    }

    if (excelDownloading) {
        return;
    }
    var data = {
        'donems': JSON.stringify(donems),
        'bankas': JSON.stringify(bankas),
        'tablos': JSON.stringify(tablos),
        'grups': JSON.stringify(grups),
        'olcum': selectChartValue.olcum,
        'kkb_terms': JSON.stringify([]),
        //'fields': JSON.stringify(getPivotFields()),
        'chartId': 1,
        'reportType': 1,
        'birimVal': birimVal,
        'pivotIndex': pivotIndex,
        'decimal': selected.decimal,
        'selected': JSON.stringify({
            TP: selected.TP,
            YP: selected.YP,
            TOPLAM: selected.TOPLAM
        })
    };

    $.ajax({
        type: 'POST',
        dataType: 'json',
        url: tomcatEndPoint + type + '/' + new Date().getTime(),
        data: data,
        complete: function(q) {

            if (type == "pivot") {
                $('#pivotBankaContainer').html(q.responseText);
            } else {
                $('#resultsChart').html(q.responseText);
                jQuery("#resultChart").addClass("active");
            }


        }
    });

}



//showBanks parametresi şimdilik undefined. Kafa karıştırmasın
function getReport2(type, pivotIndex, showBanks) {

    var donems, grups, tablos;
    if (type != "pivot") {
        donems = selectChartValue.donemlerIds;
        grups = selectChartValue.bankaGruplariParams;
        tablos = selectChartValue.maliTablolarArr;
    } else {
        donems = selected.donemlerIds;
        grups = selected.bankaGruplariParams;
        tablos = selected.maliTablolarArr;
    }


    var data = {
        'donems': JSON.stringify(donems),
        'grups': JSON.stringify(grups),
        'bankas': JSON.stringify([]),
        'tablos': JSON.stringify(tablos),
        'olcum': selectChartValue.olcum,
        'chartId': 2,
        //'fields': (showBanks == true) ? JSON.stringify(getFieldsBankGroupWithBanks()) : JSON.stringify(getFieldsBankGroupWithoutBanks()),
        'reportType': 2,
        'birimVal': birimVal,
        'pivotIndex': pivotIndex,
        'decimal': selected.decimal,
        'selected': JSON.stringify({
            TP: selected.TP,
            YP: selected.YP,
            TOPLAM: selected.TOPLAM
        })
    };

    $.ajax({
        type: 'POST',
        dataType: 'json',
        url: tomcatEndPoint + type + '/' + new Date().getTime(),
        data: data,
        complete: function(q) {
            if (type == "pivot") {
                $('#pivotBankaGrupContainer').html(q.responseText);
            } else {
                $('#resultsChart').html(q.responseText);
                jQuery("#resultChart").addClass("active");
            }

        }
    });

}


function createChart(data) {

    $("#resultsChart").dxChart({
        dataSource: data,
        palette: "Bright", //"myCustomPalette",
        argumentAxis: {
            label: { overlappingBehavior: "rotate" }
        },
        commonSeriesSettings: {
            type: "stackedBar",
            valueField: "TOPLAM",
            argumentField: "BANKA",
            ignoreEmptyPoints: true
        },
        seriesTemplate: {
            nameField: "YIL"
        }
    });
}


function createChart2(data) {

    $("#resultsChart2").dxChart({
        dataSource: data,
        palette: "Bright", // "myCustomPalette",
        argumentAxis: {
            label: { overlappingBehavior: "rotate" }
        },
        commonSeriesSettings: {
            type: "stackedBar",
            valueField: "TOPLAM",
            argumentField: "BANKA_GRUBU",
            ignoreEmptyPoints: true
        },
        seriesTemplate: {
            nameField: "YIL"
        }
    });
}



function closeResults() {
    jQuery("#exportData").removeClass("active");
    jQuery("#exportData2").removeClass("active");
    if ($("#pivotBanka1").dxPivotGrid("instance")) {
        $("#pivotBanka1").dxPivotGrid("instance").getFieldChooserPopup().hide();
    }
    if ($("#pivotBankaGrup2").dxPivotGrid("instance")) {
        $("#pivotBankaGrup2").dxPivotGrid("instance").getFieldChooserPopup().hide();
    }
    jQuery("body").removeClass("body-add-for-resultspanel");
    localStorage.removeItem("2" + "-pivotgrid-storing");
    localStorage.removeItem("1" + "-pivotgrid-storing");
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

function decideSelectedBankGroups() {
    var returnObj = {};
    var nodes = dx_bankaGruplari.getNodes();
    decideSelectedBankGroupsHelper(nodes, returnObj);
    return returnObj;
}

function decideSelectedBankGroupsHelper(nodes, returnObj) {
    for (var i = 0; i < nodes.length; i++) {
        if (nodes[i].selected == true) {
            returnObj[nodes[i].key] = [nodes[i].key];
            //returnObj[nodes[i].key] = getYoungestChildsParametric(nodes[i].children);
        }
        decideSelectedBankGroupsHelper(nodes[i].children, returnObj);
    }
}

function reverseObj(obj) {
    var returnObj = {};
    for (var key in obj) {
        if (obj.hasOwnProperty(key)) {
            var arr = obj[key];
            for (var i = 0; i < arr.length; i++) {
                if (returnObj.hasOwnProperty(arr[i])) {
                    returnObj[arr[i]].push(parseInt(key));
                } else {
                    returnObj[arr[i]] = new Array();
                    returnObj[arr[i]].push(parseInt(key));
                }
            }
        }
    }
    return returnObj;
}

function createToggleEvents() {
    jQuery(".toggle-fire").click(function() {
        var container = jQuery(this).closest(".toggle-container");
        jQuery(".toggle-fire", jQuery(container)).removeClass("active");
        jQuery(".toggle-content", jQuery(container)).removeClass("active");
        var targetId = jQuery(this).attr("data-id");

        eventHost.fire("pivotTabChangedEvent", targetId);

        jQuery(".toggle-content", jQuery(container)).each(function() {
            var id = jQuery(this).attr("data-id");
            if (targetId == id) {
                jQuery(this).addClass("active");
            }
        });
        jQuery(this).addClass("active");


        // if(callback){
        //     callback(targetId);
        // }
    });
}

// function animateToggleCallback(id){
//     switch(id){
//         case 0:
//         dx_resultChart1.render();
//         break;
//         case 1:
//         dx_resultChart2.render();
//         break;
//     }
// }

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


/*var myPalette = {
    simpleSet: ['#b39358', '#e0ba76', ], // for dxChart, dxPieChart and dxBarGauge 
    indicatingSet: ['#285cc2'], // for dxCircularGauge and dxLinearGauge
    gradientSet: ['#78b6d9', '#eeba69'] // for dxVectorMap
};*/
//DevExpress.viz.registerPalette('myCustomPalette', myPalette);

//Berkay Widget'ı Dashboard'a ekleme

function addWidgetToDashboard() {

    var donems = selectChartValue.donemlerIds;
    var tablos = selectChartValue.maliTablolarArr;
    var bankas = selectChartValue.bankalarIds;


    var obj = {

        "donem": donems,
        "tables": tablos,
        "banks": bankas,
        "isGroup": false,
        "measure": [selectChartValue.olcum]
    }

    createAddToDashboardForm(obj);

}

function addPivotToDashboard() {

    var measure = [];

    if (selected.TOPLAM) {

        measure.push("TOPLAM");
    }

    if (selected.TP) {

        measure.push("TP_DEGER");
    }

    if (selected.YP) {

        measure.push("YP_DEGER");
    }

    var obj = {

        "donem": selected.donemlerIds,
        "tables": selected.maliTablolarArr,
        "banks": selected.bankalarIds,
        "isGroup": false,
        "measure": measure
    }

    createAddToDashboardForm(obj);

}

function createAddToDashboardForm(obj) {
    var formData = {

        "name": "",
        "nameEn": "",
        "description": "",
        "descriptionEn": "",
    }


    addDashboardModal = $('#addWidgetToDashboardModal').dxPopup({
        title: l("addChart"),
        closeOnBackButton: true,
        visible: true,
        showCloseButton: true,
        width: isMobile() ? getScreenW() : function() { return window.innerWidth / 3; },
        height: isMobile() ? '100vh' : 'auto',
        contentTemplate: function(e) {

            var container = '<div class = "addToDashboardContent"></div>';
            container = jQuery(container);
            var addDashboardForm = $(container).dxForm({
                formData: formData,
                items: [{

                        dataField: "name",
                        label: {
                            text: l("chartName"),
                        },
                        isRequired: true
                    }, {
                        dataField: "nameEn",
                        value: "",
                        label: {
                            text: l("chartNameEng"),
                        }
                    },
                    {
                        dataField: "description",
                        value: "",
                        label: {
                            text: l("chartDescription"),
                        }
                    },
                    {
                        dataField: "descriptionEn",
                        value: "",
                        label: {
                            text: l("chartDescriptionEng"),
                        }
                    },
                    {
                        label: {
                            text: l("dashboardToInclude"),
                        },
                        editorType: "dxSelectBox",
                        dataField: "dashboard_id",
                        editorOptions: {
                            dataSource: dashboardNames,
                            displayExpr: "name",
                            valueExpr: "id",
                            searchEnabled: true,
                            showSelectionControls: true,
                            showClearButton: true
                        }
                    },
                    {
                        editorType: "dxButton",
                        editorOptions: {
                            text: l("add"),
                            type: "success",
                            onClick: function(e) {
                                var data = addDashboardForm.option("formData");

                                if (!data.name || data.name.trim() == "") {

                                    DevExpress.ui.notify(l("chartNameRequired"), "error", 1000);
                                    return;
                                }

                                if (!data.dashboard_id || data.dashboard_id.trim() == "") {

                                    DevExpress.ui.notify(l("dashboardToIncludeRequired"), "warning", 1000);
                                    return;
                                }

                                saveWidget(obj, addDashboardForm.option("formData"));
                            }
                        }
                    }
                ]
            }).dxForm("instance");
            e.append(container);
        }
    }).dxPopup("instance");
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


function saveWidget(settings, fields) {

    settings = JSON.stringify(settings);
    var widgetData = fields;
    widgetData.settings = settings;
    widgetData.type = addWidgetType;


    addWidget(widgetData).done(function(responseJSON) {
        if (responseJSON.status >= 200 && responseJSON.status < 300) {

            DevExpress.ui.notify(l("addedSuccesfully"), "success", 1000);
            addDashboardModal.hide();
        } else {
            DevExpress.ui.notify(responseJSON.message, "error", 1000);
        }
    });


    //Burada tek bir widget formatı oluşturularak api_consumer'daki addWidget çağırılacak.
}

function maliTabloCustomizeDeger(index) {
    var prefix = "";
    var parentCount = selected.maliTablolarArr[index].PARENTS.length;
    for (var i = 1; i < parentCount; i++) {
        prefix = prefix + "-";
    }
    return (prefix ? (prefix + "> ") : "");
}