var objParametreler = {
    dx_element: null,
    init: function(element, dataSource, selectedItems) {
        dataSource.sortNumerically("ORDER_NO", true);
        this.dx_element = $(element).dxList({
            dataSource: dataSource,
            searchExpr: "PARAMETRE",
            selectByClick: true,
            selectionMode: "multiple",
            searchEnabled: true,
            keyExpr: "PARAMETRE_UK",
            pageLoadMode: "scrollBottom",
            showSelectionControls: true,
            selectionMode: 'all',
            selectAllMode: "allPages",
            searchEditorOptions: {
                placeholder: l("search")
            },
            itemTemplate: function(data) {
                return $("<div>").text(data.PARAMETRE);
            },
            onSelectionChanged: function(data) {
                selected.parametreler = this.option("selectedItemKeys");
                hasChange.parametreler = true;
                mobileRefresh.bolgeler = true;
                mobileRefresh.yillar = true;
                filterBasketHandler(2);
                lsSet('blg_selected', selected);
            }
        }).dxList("instance");

        if (selectedItems != undefined && selectedItems.length != undefined) {
            this.dx_element.option('selectedItemKeys', selectedItems);
        }
    },

    removeFromList: function(key) {
        this.dx_element.option('selectedItemKeys', selected.parametreler);
        lsSet('blg_selected', selected);
    }

}