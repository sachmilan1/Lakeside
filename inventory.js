async function loadInvertoryTable(){
    const placeholder = document.getElementById('inventory-placeholder');
    
    // If no placeholder return rather than breaking thr page
    if(!placeholder)return;

    const params = new URLSearchParams(window.location.search);
    
}