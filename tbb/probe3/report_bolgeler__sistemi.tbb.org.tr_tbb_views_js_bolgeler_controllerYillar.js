var objYillar = {
    dx_element: null,
    init: function(element, dataSource, selectedItems) {
        dataSource.sortNumerically("yil", false);
        this.dx_element = $(element).dxList({
            dataSource: dataSource,
            searchExpr: "yil",
            selectByClick: true,
            selectionMode: "multiple",
            searchEnabled: true,
            keyExpr: "yil",
            pageLoadMode: "scrollBottom",
            showSelectionControls: true,
            selectionMode: 'all',
            selectAllMode: "allPages",
            searchEditorOptions: {
                placeholder: l("search")
            },
            itemTemplate: function(data) {
                return $("<div>").text(data.yil);
            },
            onSelectionChanged: function(data) {
                selected.yillar = this.option("selectedItemKeys");
                hasChange.yillar = true;
                mobileRefresh.parametreler = true;
                mobileRefresh.bolgeler = true;
                filterBasketHandler(1);
                lsSet('blg_selected', selected);
            }
        }).dxList("instance");

        if (selectedItems != undefined && selectedItems.length != undefined) {
            this.dx_element.option('selectedItemKeys', selectedItems);
        }
    },

    removeFromList: function(key) {
        this.dx_element.option('selectedItemKeys', selected.yillar);
        lsSet('blg_selected', selected);
    }

}