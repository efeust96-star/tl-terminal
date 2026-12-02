var sliderInstance;
var sliderOptions = {};
var sliderSnapshot;
var sliderDefaultVals = {};

var removeBtnWidth = 26;
var addSliderWait = false;
var sliderTextNodesValue = 7;

var sliderElement = $("#slider")[0];

jQuery(document).ready(function() {

});

function createDonemlerSlider(lsData) {

    var sliderStart = new Array();
    if (lsData == true) {
        for (var i = 0; i < selected.donemlerSliderPoints.length; i++) {
            sliderStart.push(formatTBBDateToSlider(selected.donemlerSliderPoints[i].start));
            sliderStart.push(formatTBBDateToSlider(selected.donemlerSliderPoints[i].end));
        }
    }

    if(isMobile()){
        if(lsData == true){
            sliderStart = [ formatTBBDateToSlider('1/' + sliderOptions.startPoint), formatTBBDateToSlider('12/' + sliderOptions.endPoint) ]
            props_donemlerSlider.connect = [false, true, false];
        }else{
            sliderDefaultVals.start = formatTBBDateToSlider('1/' + sliderOptions.startPoint);
            sliderDefaultVals.end = formatTBBDateToSlider('12/' + sliderOptions.endPoint);
        }
    }

    sliderInstance = noUiSlider.create(sliderElement, {
        start: (lsData == true) ? sliderStart : [sliderDefaultVals.start, sliderDefaultVals.end],
        connect: (lsData == true) ? props_donemlerSlider.connect : [false, true, false],
        tooltips: true,
        behaviour: 'tap-drag',
        range: {
            'min': sliderOptions.startPoint,
            'max': sliderOptions.endPoint
        },
        format: {
            to: formatSliderToTBBDate,
            from: function(value) {
                return value;
            }
        },
        pips: { mode: 'count', values: sliderTextNodesValue }
    });

    sliderSnapshot = sliderInstance.options.start;

    sliderInstance.on('update', function(values, handle) {
        updateRemoveBtnPositions();
    });

    sliderInstance.on('end', function(values, handle) {
        setSelectedTerms(false);

    });
    setSelectedTerms(true);
    setRemoveButtons();
}

function removeSliderNode(e) {
    var id = jQuery(e).attr("data-id");
    var elements = sliderInstance.get();
    if (elements.length == 2) {
        toastr.warning(l("atLeastOnePeriodRangeRequired"));
        return;
    }
    for (var i = 0; i < elements.length; i++) {
        if (i / 2 == id) {
            delete elements[i];
            delete elements[i + 1];
        }
    }
    sliderSnapshot = new Array();
    for (var i = 0; i < elements.length; i++) {
        if (elements[i] != undefined) {
            sliderSnapshot.push(elements[i]);
        }
    }
    refreshSlider(true);
}

function addSliderNode() {
    if (addSliderWait) {
        return;
    }
    jQuery("#addSliderBtn").addClass("passive");
    addSliderWait = true;
    setTimeout(function() {
        addSliderWait = false;
        jQuery("#addSliderBtn").removeClass("passive");
    }, 500);
    var currentNodes = sliderInstance.get();
    var years = new Array();
    for (var i = 0; i < currentNodes.length; i++) {
        years.push(parseInt(currentNodes[i].split("/")[1].trim()));
    }

    if (sliderSnapshot.length == 0) {
        sliderSnapshot = new Array();
        sliderSnapshot.push(sliderDefaultVals.start);
        sliderSnapshot.push(sliderDefaultVals.end);
        return refreshSlider();
    }

    sliderSnapshot = new Array();
    for (var i = 0; i < currentNodes.length; i++) {
        sliderSnapshot.push(formatTBBDateToSlider(currentNodes[i]));
    }

    var startPoint = parseInt(sliderOptions.startPoint);
    var endPoint = parseInt(sliderOptions.endPoint);
    var availablePoints = new Array();
    for (var i = startPoint; i < endPoint; i++) {
        for (var j = 0; j <= years.length - 2; j += 2) {

            if (i >= years[j] && i <= years[j + 1]) {
                break;
            }
            if (i > years[j + 1] && j != years.length - 2) {
                continue;
            }
            availablePoints.push(i);
            break;
        }
    }

    for (var i = 0; i < availablePoints.length - 1; i++) {
        if (availablePoints[i + 1] - availablePoints[i] == 1) {
            sliderSnapshot.push(availablePoints[i]);
            sliderSnapshot.push(availablePoints[i + 1]);
            break;
        }
    }
    sliderSnapshot.sort();
    refreshSlider();
}

function refreshSlider(fromDelete) {
    sliderInstance.destroy();

    var instanceVals = sliderInstance.get();
    var currentVals = sliderSnapshot;
    if (currentVals.length == 0) {
        return;
    }
    if (fromDelete) {
        for (var i = 0; i < currentVals.length; i++) {
            currentVals[i] = formatTBBDateToSlider(currentVals[i]);
        }
    }
    var connectArr = new Array();
    for (var i = 0; i < currentVals.length + 1; i++) {
        if (i % 2 == 1) {
            connectArr.push(true);
        } else connectArr.push(false);
    }

    sliderInstance = noUiSlider.create(sliderElement, {
        start: currentVals,
        connect: connectArr,
        tooltips: true,
        range: {
            'min': sliderOptions.startPoint,
            'max': sliderOptions.endPoint
        },
        behaviour: 'tap-drag',
        format: {
            to: formatSliderToTBBDate,
            from: function(value) {
                return value;
            }
        },
        pips: { mode: 'count', values: sliderTextNodesValue }
    });

    var pips = sliderElement.querySelectorAll('.noUi-value');


    props_donemlerSlider.connect = connectArr;
    lsSet("mlt_props_donemlerSlider", props_donemlerSlider);
    lsSet("mlt_selected", selected);

    setTimeout(function() {
        setRemoveButtons();
    }, 1);


    setTimeout(function() {
        sliderInstance.on('update', function(values, handle) {
            updateRemoveBtnPositions();
        });

        sliderInstance.on('end', function(values, handle) {
            setSelectedTerms(false);
        });
    }, 2);
    setSelectedTerms(false);

}

function formatSliderToTBBDate(value) {
    var floatVal = parseFloat(value);
    var yearVal = Math.floor(value)
    var decimalPart = floatVal - yearVal;
    var monthVal = Math.round(12 * decimalPart) + 1;
    monthVal > 11 ? monthVal = 12 : monthVal = monthVal;
    return monthVal + " / " + yearVal;
}

function formatTBBDateToSlider(str) {
    var valStrArr = str.toString().split("/");
    var yearVal = parseFloat(valStrArr[1]);
    var decimalPart = parseFloat(parseInt(valStrArr[0]) / 12 - (1 / 12));
    return yearVal + decimalPart;
}

function setRemoveButtons() {
    setTimeout(function() {
        jQuery(".noUi-connect").each(function(index) {
            var leftStr = getRelativeLeft(jQuery(this));
            var btnElement = '<div class="noUi-remove-connect" data-id="' + index + '" onclick="removeSliderNode(this);" style=" left: ' + leftStr + ' "></div>';
            jQuery("#slider").append(btnElement);
        });

    }, 200);
}

function updateRemoveBtnPositions() {
    jQuery(".noUi-connect").each(function(index) {
        var connectElem = jQuery(this);
        jQuery('.noUi-remove-connect').each(function(index2) {
            if (index == index2) {
                var leftStr = getRelativeLeft(jQuery(connectElem));
                jQuery(this).css("left", leftStr);
            }
        });
    });
}

function getRelativeLeft(e) {
    var rect = jQuery(e)[0].getBoundingClientRect();
    var parentRect = jQuery(e).parent()[0].getBoundingClientRect();
    var left = rect.left - parentRect.left;
    var leftPerc = left / parentRect.width * 100;
    var leftOffset = parseInt((rect.width - removeBtnWidth) / 2);
    var leftStr = 'calc(' + leftPerc + '% + ' + leftOffset + 'px)';
    return leftStr;
}

function generateValsSlider() {

    var minIndex = mlt_data_donemlerArr.findMin('YIL');
    var maxIndex = mlt_data_donemlerArr.findMax('YIL');

    //slider limits
    sliderOptions.startPoint = parseInt(mlt_data_donemlerArr[minIndex]['YIL']);
    sliderOptions.endPoint = parseInt(mlt_data_donemlerArr[maxIndex]['YIL'] + 1);

    // var currentDate = new Date();
    // var mm = currentDate.getMonth();
    // var yyyy = currentDate.getFullYear();
    // var prevYYYY = parseInt(yyyy) - 1;
    // var endStr = mm  + "/" +yyyy;
    // var startStr = mm + "/" + prevYYYY;


    var endStr = "12/" + sliderOptions.endPoint.toString();
    var startStr = "12/" + (sliderOptions.endPoint - 3).toString();

    sliderDefaultVals.start = formatTBBDateToSlider(startStr);
    sliderDefaultVals.end = formatTBBDateToSlider(endStr);

}

function setSelectedTerms(first) {
    var checkpoints = sliderInstance.get();
    var termsArr = new Array();
    for (var i = 0; i < checkpoints.length - 1; i += 2) {
        termsArr.push({ "start": checkpoints[i].toString().replaceAll(" ", ""), "end": checkpoints[i + 1].toString().replaceAll(" ", "") });

    }

    selected.donemlerSliderPoints = termsArr;
    lsSet("mlt_selected", selected);
    props_donemlerSlider.connect = sliderInstance.options.connect;
    lsSet("mlt_props_donemlerSlider", props_donemlerSlider);
    if (first) {
        // initFields();
    } else {
        getRangeDonems();
    }
}

function loaderOnDonemler() {
    jQuery("#range-selector").css("opacity", 0);
    jQuery("#slider").css("opacity", 0);
    jQuery("#range-loader").css("transform", "scale(1)");
}

function loaderOffDonemler() {
    jQuery("#range-selector").css("opacity", 1);
    jQuery("#slider").css("opacity", 1);
    jQuery("#range-loader").css("transform", "scale(0)");
    jQuery(".selector-actions-container").css("opacity", 1);
}

function reRenderRangeSelector() {
    // loaderOnDonemler();
    setTimeout(function() {
        //     rangeSelector.render();
        //     loaderOffDonemler();
        fitSliderToChart();
    }, 202);
}

function fitSliderToChart() {
    // var slider = jQuery("#slider");
    // var container = jQuery(slider).closest(".colored-content-header");
    // chartDiv = jQuery(".dxc-grids-group", jQuery(container));
    // var width = jQuery(chartDiv)[0].getBoundingClientRect().width;
    // jQuery(slider).width(width);
    updateRemoveBtnPositions();
}