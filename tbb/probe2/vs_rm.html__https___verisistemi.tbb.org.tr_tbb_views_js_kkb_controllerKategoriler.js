var objKategoriler = {
    dx_element: null,
    init: function(element, dataSource) {
        if (dataSource != null) { dataSource.sortAlphabetically("KATEGORI"); }
        var tree = {};
        var id = 0;
        for (var i = 0; dataSource != null && i < dataSource.length; i++) {
            var record = dataSource[i];
            var kategori = currentLanguage == "en" ? record["KATEGORI_EN"] : record["KATEGORI"];
            var altKategori1 = currentLanguage == "en" ? record["ALT_KATEGORI_1_EN"] : record["ALT_KATEGORI_1"];
            var altKategori2 = currentLanguage == "en" ? record["ALT_KATEGORI_2_EN"] : record["ALT_KATEGORI_2"];
            if (!tree.hasOwnProperty(kategori)) {
                tree[kategori] = {
                    id: ++id,
                    text: kategori,
                    items: [],
                    expanded: true,
                    UK_KATEGORI: record["UK_KATEGORI"],
                    obj: record
                }
            }
            var root = tree[kategori];
            var node = root.items.findByKey("text", altKategori1);
            if (node != null && altKategori1 && altKategori1 != "-" && altKategori1 != "") {} else if (altKategori1 && altKategori1 != "-" && altKategori1 != "") {
                root.items.push({
                    id: ++id,
                    text: altKategori1,
                    items: [],
                    expanded: true,
                    UK_KATEGORI: record["UK_KATEGORI"],
                    obj: record
                });
                delete root.UK_KATEGORI;
                delete root.obj;
            }
            var node = root.items.findByKey("text", altKategori1);
            if (node != null && altKategori1 && altKategori1 != "-" && altKategori1 != "") {
                var node2 = node.items.findByKey("text", altKategori2);
                if (node2 == null && altKategori2 && altKategori2 != "-" && altKategori2 != "") {
                    node.items.push({
                        id: ++id,
                        text: altKategori2,
                        expanded: true,
                        UK_KATEGORI: record["UK_KATEGORI"],
                        obj: record
                    });
                    delete node.UK_KATEGORI;
                    delete node.obj;
                }
            }

        }
        var sortedTree = this.sortTreeElements(ObjectValues(tree));
        this.dx_element = $(element).dxTreeView({
            dataSource: sortedTree,
            searchExpr: ["KATEGORI", "KATEGORI_EN", "ALT_KATEGORI_1", "ALT_KATEGORI_1_EN", "ALT_KATEGORI_2", "ALT_KATEGORI_2_EN"],
            selectByClick: true,
            searchEnabled: true,
            showCheckBoxesMode: "selectAll",
            selectionMode: 'multiple',
            //keyExpr: "UK_KATEGORI",
            noDataText: l("categorySelect"),
            onItemSelectionChanged: function(e) {
                var selections = this.getIdSelections(e.node);
                if (selections.selected.length > 0) {
                    for (var i = 0; i < selections.selected.length; i++) {
                        selected.kategoriler.addUniqueByKey("UK_KATEGORI", selections.selected[i]);
                    }
                }
                if (selections.unSelected.length > 0) {
                    for (var i = 0; i < selections.unSelected.length; i++) {
                        selected.kategoriler.removeValue("UK_KATEGORI", selections.unSelected[i].UK_KATEGORI);
                    }
                }
                filterBasketHandler();
                lsSet("kkb_selected", selected);
            }.bind(this),
            onSelectAllValueChanged: function(e) {
                if (e.value) {} else {
                    selected.kategoriler = [];
                }
                var nodes = e.component.getNodes();
                for (var i = 0; i < nodes.length; i++) {
                    var selections = this.getIdSelections(nodes[i]);
                    if (selections.selected.length > 0) {
                        for (var j = 0; j < selections.selected.length; j++) {
                            selected.kategoriler.addUniqueByKey("UK_KATEGORI", selections.selected[j]);
                        }
                    }
                }
                filterBasketHandler();
                lsSet("kkb_selected", selected);
            }.bind(this)
        }).dxTreeView("instance");
    },

    sortTreeElements: function(nodes) {
        nodes.sortAlphabetically("text");
        for (var i = 0; i < nodes.length; i++) {
            if (nodes[i].items && nodes[i].items.length > 0) {
                nodes[i].items = this.sortTreeElements(nodes[i].items);
            }
        }
        return nodes;
    },

    getIdSelections: function(node) {
        var selectedIds = [];
        var unSelectedIds = [];
        if (node.itemData.hasOwnProperty("UK_KATEGORI"))
            if (node.selected) {
                selectedIds.push(node.itemData.obj);
            } else {
                unSelectedIds.push(node.itemData.obj);
            }

        if (node.items && node.items.length > 0) {
            for (var i = 0; i < node.items.length; i++) {
                var selections = this.getIdSelections(node.items[i]);
                selectedIds = selectedIds.concat(selections.selected);
                unSelectedIds = unSelectedIds.concat(selections.unSelected);
            }
        }
        return {
            selected: selectedIds,
            unSelected: unSelectedIds
        }
    },

    selectKategories: function(selected) {
        if (selected && selected.length > 0) {
            var ds = this.dx_element.option("dataSource");
            var selectedIds = [];
            for (var i = 0; i < selected.length; i++) {
                selectedIds = selectedIds.concat(this.selectKategori({ items: ds }, selected[i].UK_KATEGORI));
            }
            for (var i = 0; i < selectedIds.length; i++) {
                this.dx_element.selectItem(selectedIds[i]);
            }
        }
    },

    selectKategori: function(node, kategori) {
        var selectedIds = [];
        if (node.UK_KATEGORI == kategori) {
            selectedIds.push(node.id);
        } else if (node.items && node.items.length > 0) {
            for (var i = 0; i < node.items.length; i++) {
                selectedIds = selectedIds.concat(this.selectKategori(node.items[i], kategori));
            }
        }
        return selectedIds;
    }
}