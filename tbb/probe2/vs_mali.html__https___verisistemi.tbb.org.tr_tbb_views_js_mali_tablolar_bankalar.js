function bankalarCreate(data) {
    dx_bankalar = $("#bankalarList").dxList({
        dataSource: data,
        searchExpr: "TR_ADI",
        selectByClick: true,
        selectionMode: "multiple",
        searchEnabled: true,
        keyExpr: "BANKA_KODU",
        pageLoadMode: "scrollBottom",
        showSelectionControls: true,
        selectionMode: 'all',
        selectAllMode: "allPages",
        selectedItemKeys: feedFromLocalStorage == true ? selected.bankalarIds : [],
        searchEditorOptions: {
            placeholder: l("search")
        },
        itemTemplate: function(data) {
            return $("<div>").text(data.TR_ADI);
        },
        onSelectionChanged: function(data) {
            selected.bankalarIds = dx_bankalar.option("selectedItemKeys");
            selected.bankalar = dx_bankalar.option("selectedItems");
            filterBasketHandler(3);
            hasChange.bankalar = true;
            lsSet("mlt_selected", selected);
        }
    }).dxList("instance");

    if (feedFromLocalStorage == true) {
        filterBasketHandler(3);

    }
    $("#searchMode").dxSelectBox({
        dataSource: ["contains"],
        value: "contains",
        onValueChanged: function(data) {
            listWidget.option("searchMode", data.value);
        }
    }).dxSelectBox("instance");
}

function bankalarRefresh(data) {
    dx_bankalar.option("dataSource", data);
    dx_bankalar.option("selectedItemKeys", selected.bankalarIds);

    // for(var key in props_bankalar.selectedItems){
    //     if(props_bankalar.selectedItems.hasOwnProperty(key)){
    //         if(props_bankalar.selectedItems[key] == true){
    //             dx_bankalar.selectItem(key);
    //         }
    //     }
    // }

    // for (var i = 0; i < selected.bankalarIds.length; i++) {
    //     dx_bankalar.selectItem(parseInt(selected.bankalarIds[i]));
    // }
}

function removeFromBasket_banka(key) {
    selected.bankalarIds.remove(key);
    var arr = dx_bankalar.option("selectedItems");
    var itemToRemove;
    for (var i = 0; i < arr.length; i++) {
        if (arr[i].BANKA_KODU == key) {
            itemToRemove = arr[i];
        }
    }
    dx_bankalar.unselectItem(itemToRemove);
    lsSet("mlt_selected", selected);
    filterBasketHandler(3);
}