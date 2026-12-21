for(const link of document.querySelectorAll('[data-widget-back]')){
    link.onclick=event=>{
        if(window.PalaceWidget?.open){
            event.preventDefault();
            window.PalaceWidget.open(link.dataset.widgetBack);
        }
    };
}
