var mainArr = new Array();

jQuery(document).ready(function() {
    if (isMobile()) {
        jQuery(".donemler-select-wrapper").addClass("passive");
        jQuery(".toggle-donem-selector-btn").addClass("rotated");
    }
});

function fillDonemlerSelector() {
    var ul = jQuery("#donemlerSelector");
    var container = jQuery(ul).closest(".donemler-select-container");
    jQuery(ul).html('');
    var innerHTML = '';
    mainArr = new Array;
    tempArr = selected.donemlerInRange.distinctArrayByKey("YIL");
    for (var i = 0; i < tempArr.length; i++) {
        mainArr.push({ "YIL": tempArr[i].YIL });
    }
    if (props_donemlerSelector.activeYear == undefined || props_donemlerSelector.activeYear == null) {
        var index = mainArr.findMax("YIL");
        props_donemlerSelector.activeYear = mainArr[index].YIL;
    } else {
        if (mainArr.containsVal("YIL", props_donemlerSelector.activeYear) == false) {
            var index = mainArr.findMax("YIL");
            props_donemlerSelector.activeYear = mainArr[index].YIL;
        }
    }
    countSelectedByYear();
    mainArr.sortNumerically("YIL", false); //desc sort

    for (var i = 0; i < mainArr.length; i++) {
        var hasVal = mainArr[i].count > 0 ? "has-val" : "";
        var subMenuHTML = createSubListHTML(mainArr[i]);
        var starter = (mainArr[i].count > 0) ? '<li class="active" onclick="yearClick(this)" data-year = "' + mainArr[i].YIL + '">' : '<li onclick="yearClick(this)" data-year = "' + mainArr[i].YIL + '">';
        innerHTML += (starter + mainArr[i].YIL + '  <span class="selected-count ' + hasVal + '"> ' + mainArr[i].count + ' </span><div class="more-btn" onclick="yearMore(event, this)"><i class="fas fa-arrow-down"></i></div>' + subMenuHTML + '</li>');
    }


    // for(var i = 0 ; i < arr.length ; i++){
    //     var starter = (selected.donemlerIds.containsBasic(arr[i].KEY) > -1) ? '<li class="selected" onclick="donemSelectorClick(this)" data-id = "'+ arr[i].KEY + '">' : '<li onclick="donemSelectorClick(this)" data-id = "'+ arr[i].KEY + '">';
    //     innerHTML += ( starter + arr[i].YIL + " "  + arr[i].AY_STR +'</li>' );
    // }
    jQuery(ul).html(innerHTML);

    var targetHeight = 0;
    jQuery("ul, div.selector-actions-container", jQuery(container)).each(function() {
        targetHeight += parseInt(jQuery(this)[0].getBoundingClientRect().height);
    });
    jQuery(container).css("max-height", targetHeight + "px");
    jQuery(container).css("height", targetHeight + "px");

    if (isMobile()) {
        jQuery(".donemler-select-wrapper").css("height", targetHeight + "px");
    }

    lsSet('mlt_props_donemlerSelector', props_donemlerSelector);
    jQuery("li", jQuery(ul)).each(function() {
        // var year = jQuery(this).attr("data-year");
        // if(year == props_donemlerSelector.activeYear){
        //     yearClick(jQuery(this));
        // }
    });

    // filterBasketHandler(4);
}

function yearClick(element) {
    var year = parseInt(jQuery(element).attr("data-year"));
    var donemlerArr = selected.donemlerInRange.filterByKey("YIL", year);

    var willRemain = false;
    if (jQuery(element).hasClass("active") && hasAllChildrenSelected(donemlerArr)) {
        for (var i = 0; i < donemlerArr.length; i++) {
            if (selected.donemlerIds.length > 1) {
                selected.donemlerIds.remove(donemlerArr[i].KEY);
            } else {
                toastr.warning(l("donemAutoSelectAtLeastOne"));
                willRemain = true;
                break;
            }
        }

        if (!willRemain) {
            jQuery(element).removeClass("active");
        }
    } else {
        for (var i = 0; i < donemlerArr.length; i++) {
            selected.donemlerIds.addUnique(donemlerArr[i].KEY);
        }
        jQuery(element).addClass("active");
    }

    hasChange.donemler = true;
    mobileRefresh.maliTablolar = true;
    mobileRefresh.bankalar = true;
    // props_donemlerSelector.activeYear = year;
    // var container = jQuery(element).closest(".bubble-ul-w");
    // jQuery("li", jQuery(container)).removeClass("active");
    // jQuery(element).addClass("active");


    // fillSubList(donemlerArr);

    // id = parseInt(id);
    fillDonemlerSelector();
    lsSet("mlt_selected", selected);
    filterBasketHandler(4);
    // for(var i = 0 ; i < selected.donemlerIds.length ; i++){
    //     if(selected.donemlerIds[i] == id){
    //         if(selected.donemlerIds.length == 1){
    //             toastr.warning('En az 1 dönem seçili olmalıdır');
    //             return;
    //         }
    //         selected.donemlerIds.remove(id);
    //         jQuery(element).removeClass("selected");
    //         hasChange.donemler = true;
    //         fillDonemlerSelector();
    //         filterBasketHandler(4);
    //         return;
    //     }
    // }



}

function createSubListHTML(yearObj) {

    var subMenuHTML = '<div class="li-bubble-sub-menu"> <ul>';
    yearObj.children.sortNumerically("AY", true);
    var arr = yearObj.children;
    for (var i = 0; i < arr.length; i++) {
        if (selected.donemlerIds.containsBasic(arr[i].KEY) > 0) {
            subMenuHTML += '<li class="selected" onclick="donemSelectorClick(event, this)" data-id = "' + arr[i].KEY + '">' + arr[i].YIL + '  ' + months[arr[i].AY] + '</li>'
        } else {
            subMenuHTML += '<li onclick="donemSelectorClick(event, this)" data-id = "' + arr[i].KEY + '">' + arr[i].YIL + '  ' + months[arr[i].AY] + '</li>'
        }
    }
    subMenuHTML += "</ul></div>"
    return subMenuHTML;
}

function yearMore(event, element) {

    var currentState = jQuery(element).hasClass("active");
    var container = jQuery(element).closest("li");
    var iconElement = jQuery("svg", jQuery(element));
    var subMenu = jQuery(".li-bubble-sub-menu", jQuery(container));
    jQuery(".li-bubble-sub-menu.active").removeClass("active");

    if (currentState == false) {
        jQuery(".more-btn.active").removeClass("active");
        jQuery(".bubble-ul-w li").not(".li-bubble-sub-menu li").removeClass("expanded");
        jQuery(".li-bubble-sub-menu svg[data-icon='times']").attr("data-icon", "arrow-down");
        jQuery(subMenu).addClass("active");
        jQuery(element).addClass("active");
        jQuery(container).addClass("expanded");
        jQuery(iconElement).attr("data-icon", "times");
    } else {
        jQuery(subMenu).removeClass("active");
        jQuery(element).removeClass("active");
        jQuery(container).removeClass("expanded");
        jQuery(iconElement).attr("data-icon", "arrow-down");
    }



    event.stopPropagation();

}

function fillSubList(arr) {
    var ul = jQuery("#donemlerSelectorSubList");
    var container = jQuery(ul).closest(".donemler-select-container");
    jQuery(ul).html('');
    var innerHTML = '';

    for (var i = 0; i < arr.length; i++) {
        var starter = (selected.donemlerIds.containsBasic(arr[i].KEY) > -1) ? '<li class="selected" onclick="donemSelectorClick(this)" data-id = "' + arr[i].KEY + '">' : '<li onclick="donemSelectorClick(this)" data-id = "' + arr[i].KEY + '">';
        innerHTML += (starter + arr[i].YIL + " " + arr[i].AY_STR + '</li>');
    }

    jQuery(ul).html(innerHTML);
    var targetHeight = 0;
    jQuery("ul", jQuery(container)).each(function() {
        targetHeight += parseInt(jQuery(this)[0].getBoundingClientRect().height);
    });
    jQuery(container).css("max-height", targetHeight + "px");
    // jQuery("#donemlerSelectAllBtn").removeClass("active");

}

function countSelectedByYear() {
    for (var i = 0; i < mainArr.length; i++) {
        mainArr[i].count = 0;
        var donemlerArr = selected.donemlerInRange.filterByKey("YIL", mainArr[i].YIL);
        mainArr[i].children = donemlerArr;
    }
    for (var i = 0; i < selected.donemlerIds.length; i++) {
        if (selected.donemlerIds[i] != undefined && selected.donemlerIds[i] != null) {
            for (var j = 0; j < mainArr.length; j++) {
                if (mlt_data_donemler[selected.donemlerIds[i]].YIL == mainArr[j].YIL) {
                    mainArr[j].count++;
                    break;
                }
            }
        }
    }
}

function donemSelectorClick(event, element) {
    var id = jQuery(element).attr("data-id");
    id = parseInt(id);
    for (var i = 0; i < selected.donemlerIds.length; i++) {
        if (selected.donemlerIds[i] == id) {
            if (selected.donemlerIds.length == 1) {
                toastr.warning(l("atLeastOnePeriodRequired"));
                return;
            }
            selected.donemlerIds.remove(id);
            jQuery(element).removeClass("selected");
            hasChange.donemler = true;
            mobileRefresh.maliTablolar = true;
            mobileRefresh.bankalar = true;
            fillDonemlerSelector();
            filterBasketHandler(4);
            event.stopPropagation();
            return;
        }
    }
    selected.donemlerIds.addUnique(id);
    jQuery(element).addClass("selected");
    hasChange.donemler = true;
    mobileRefresh.maliTablolar = true;
    mobileRefresh.bankalar = true;
    lsSet("mlt_selected", selected);
    fillDonemlerSelector();
    filterBasketHandler(4);
    event.stopPropagation();
}

function donemlerSelectorSelectAll(element) {
    var arr = selected.donemlerInRange;
    if (jQuery(element).hasClass("active")) {
        for (var i = 0; i < arr.length; i++) {
            selected.donemlerIds.remove(arr[i].KEY);
        }
        jQuery("#donemlerSelector li").removeClass("selected");
        jQuery(element).removeClass("active");
    } else {
        for (var i = 0; i < arr.length; i++) {
            selected.donemlerIds.addUnique(arr[i].KEY);
        }
        jQuery("#donemlerSelector li").addClass("selected");
        jQuery(element).addClass("active");
    }
    hasChange.donemler = true;
    mobileRefresh.maliTablolar = true;
    mobileRefresh.bankalar = true;
    fillDonemlerSelector();
    lsSet("mlt_selected", selected);
    filterBasketHandler(4);
}

function toggleDonemSelector(element) {
    var selector = jQuery("#donemlerSelector");
    var container = jQuery(selector).closest(".donemler-select-wrapper");
    if (jQuery(element).hasClass("rotated")) {
        jQuery(element).removeClass("rotated");
        jQuery(container).removeClass("passive")
    } else {
        jQuery(element).addClass("rotated");
        jQuery(container).addClass("passive");
    }
}

function initDonemlerSelector(lsData) {
    var arr = selected.donemlerInRange;
    arr.sortNumerically("ORDER_VAL", false); //desc sort
    if (lsData == true) {

    } else {
        for (var i = 0; i < 3; i++) {
            selected.donemlerIds.addUnique(arr[i].KEY);
        }
    }
    initFilterDependedFields();
    fillDonemlerSelector();
    filterBasketHandler(4);
    setTimeout(loaderOffDonemler(), 200);
}

function removeFromBasket_donem(key) {
    if (selected.donemlerIds.length == 1) {
        toastr.warning(l("atLeastOnePeriodRequired"));
        return;
    }
    selected.donemlerIds.remove(key);
    fillDonemlerSelector();
    lsSet("mlt_selected", selected);
    hasChange.donemler = true;
    mobileRefresh.maliTablolar = true;
    mobileRefresh.bankalar = true;
    filterBasketHandler(4);
}

function hasAllChildrenSelected(arr) {
    var returnVal = true;
    for (var i = 0; i < arr.length; i++) {
        if (selected.donemlerIds.containsBasic(arr[i].KEY) < 0) {
            returnVal = false;
        }
    }
    return returnVal;
}