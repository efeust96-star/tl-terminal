/**
 * BIAPI Event Host Class.
 * Custom event hosting, handling, firing
 * @constructs EventHost
 * @class
 */
EventHost = new Class({
    /**
     * @memberOf BIAPI.EventHost
     * @method
     * @private
     * @instance
     * @name initialize
     * @description Yeni bir EventHost nesnesi yaratır
     */
    initialize: function() {
        this.host = {};
    },
    /**
     * @memberOf BIAPI.EventHost
     * @method
     * @instance
     * @name register
     * @param {string} event {@link BIAPI.Events}
     * @param {function} handler
     * @description Parametre olarak verilen event ile handler'ı ilişkilendirir
     */
    register: function(event, handler) {
        var handlers = this.host.hasOwnProperty(event) ? this.host[event] : new Array();
        if (handlers.indexOf(handler) == -1 && handler) {
            handlers.push(handler);
            this.host[event] = handlers;
        }
    },
    /**
     * @memberOf BIAPI.EventHost
     * @method
     * @instance
     * @name unregister
     * @param {string} event {@link BIAPI.Events}
     * @param {function} handler
     * @description Parametre olarak verilen event ile handler'ın ilişkilendirmesini iptal eder
     */
    unregister: function(event, handler) {
        if (this.host.hasOwnProperty(event) && handler) {
            this.host[event].remove(handler);
        }
    },
    /**
     * @memberOf BIAPI.EventHost
     * @method
     * @instance
     * @name fire
     * @param {string} event {@link BIAPI.Events}
     * @param {JSON} parameters
     * @description Parametre olarak verilen event ile ilişkili tüm handler'ları çağırır, parameters parametresini handler'lara parametre olarak geçer
     */
    fire: function(event, parameters) {
        var handlers = this.host[event];
        if (handlers) {
            handlers.clone().forEach(function(handler) {
                try {
                    if (handler) {
                        eval("handler(parameters)");
                    }
                } catch (e) {
                    //console.error(e);
                }
            });
        }
    }
});

var eventHost = new EventHost();