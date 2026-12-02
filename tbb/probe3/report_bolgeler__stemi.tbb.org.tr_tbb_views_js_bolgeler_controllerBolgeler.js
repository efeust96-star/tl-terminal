var objBolgeler = {
    dx_element: null,
    init: function(element, dataSource, selectedItems) {
        var bolgeler = dataSource.filter(function(record) {
            return record.ISBOLGE;
        });
        var iller = dataSource.filter(function(record) {
            return !record.ISBOLGE;
        });
        bolgeler.sortNumerically("IL_KODU", true);
        iller.sortAlphabetically("TR_ADI");
        var istanbul = iller.findByKey("TR_ADI", "İstanbul");
        iller.removeByKey("TR_ADI", "İstanbul");
        iller = [istanbul].concat(iller);
        var ds = [];
        ds = ds.concat(bolgeler);
        ds = ds.concat(iller);
        this.dx_element = $(element).dxList({
            dataSource: ds,
            searchExpr: "TR_ADI",
            selectByClick: true,
            searchEnabled: true,
            keyExpr: "KEY",
            showSelectionControls: true,
            selectionMode: 'all',
            selectAllMode: "allPages",
            pageLoadMode: "scrollBottom",
            searchEditorOptions: {
                placeholder: l("search")
            },
            itemTemplate: function(data) {
                return $("<div>").text(data.TR_ADI);
            },
            onSelectionChanged: function(data) {
                selected.bolgeler = this.option("selectedItemKeys");
                hasChange.bolgeler = true;
                mobileRefresh.parametreler = true;
                mobileRefresh.yillar = true;
                filterBasketHandler(0);
                lsSet('blg_selected', selected);
            }
        }).dxList("instance");

        if (selectedItems != undefined && selectedItems.length != undefined) {
            this.dx_element.option('selectedItemKeys', selectedItems);
        }
    },

    removeFromList: function(key) {
        this.dx_element.option('selectedItemKeys', selected.bolgeler);
        lsSet('blg_selected', selected);
    }
}