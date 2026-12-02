var objYillar = {
    dx_element: null,
    init: function(element, dataSource, selectedItems) {
        dataSource.sortAlphabetically("DONEM", false);
        this.dx_element = $(element).dxList({
            dataSource: dataSource,
            searchExpr: "DONEM",
            selectByClick: true,
            searchEnabled: true,
            showSelectionControls: true,
            selectionMode: 'all',
            selectAllMode: "allPages",
            keyExpr: "DONEM",
            pageLoadMode: "scrollBottom",
            itemTemplate: function(data) {
                return $("<div>").text(data.DONEM);
            },
            onSelectionChanged: function(data) {
                selected.yillar = this.option("selectedItems");
                filterBasketHandler();
                lsSet("kkb_selected", selected);
            }
        }).dxList("instance");

        if (selectedItems != undefined && selectedItems.length != undefined) {
            this.dx_element.option('selectedItemKeys', selectedItems);
        }
    },
}