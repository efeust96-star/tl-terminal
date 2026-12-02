var objRaporAdi = {
    dx_element: null,
    init: function(element, dataSource) {
        dataSource.sortAlphabetically("RAPOR_ADI");
        this.dx_element = $(element).dxList({
            dataSource: dataSource,
            searchExpr: ["RAPOR_ADI", "RAPOR_ADI_EN"],
            selectByClick: true,
            selectionMode: "single",
            searchEnabled: true,
            keyExpr: "UK_RAPOR",
            pageLoadMode: "scrollBottom",
            itemTemplate: function(data) {
                return $("<div class='categoryNameText'>").text(currentLanguage == "en" ? data.RAPOR_ADI_EN : data.RAPOR_ADI);
            },
            onSelectionChanged: function(data) {
                selected.flag = true;
                var greenChecker = [];
                //kategorisi olmayan raporu selected yapiyor
                for (var i = 0; i < this.option("selectedItems").length; i++) {
                    if (this.option("selectedItems")[i].UK_KATEGORI == 0) {
                        selected.raporAdi.addUniqueByKey("UK_RAPOR", this.option("selectedItems")[i]);
                        filterBasketHandler();
                        lsSet("kkb_selected", selected);
                    }
                }

                if (this.option("selectedItems").length > 0) {
                    objKategoriler.init(pageElements.kategoriler, null); //kategoriler listesi bosaltilir
                    var promise = reloadKategoriler(this.option("selectedItemKeys")); //secilen rapora göre doldurulur
                    //tiklanan rapor adiyla onceden select edilen kategori ayni mi kontrolu
                    for (var i = 0; i < selected.kategoriler.length; i++) {
                        if (this.option("selectedItems")[0].UK_RAPOR == selected.kategoriler[i].UK_RAPOR) {
                            greenChecker.push(selected.kategoriler[i]);
                        }
                    }
                    promise.done(function() {
                        objKategoriler.selectKategories(greenChecker);
                    });
                    //objKategoriler.dx_element.option("selectedItems", greenChecker);

                } else {
                    objKategoriler.init(pageElements.kategoriler, null);
                }
            }
        }).dxList("instance");
    },
}