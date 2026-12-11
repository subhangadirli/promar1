const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('C:/Users/Администратор/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const file = pathToFileURL(path.resolve(__dirname, '../../outputs/ofisiant-video-maket.html')).href;
const existingCategoryCounts = new Map([
  ['Araqlar', 4], ['Desertlər', 1], ['Fast food', 16], ['İsti içkilər', 8],
  ['İsti yeməklər', 21], ['Likor', 2], ['Meyvə assorti', 2],
]);
const demoItemsPerNewlyPopulatedCategory = 6;
const totalProducts = 138, totalDemoPrices = 120;
const railCommandIds = ['quantity','print:kitchen','bill','payment','print:print','catalog','merge','split','cancel-line','cancel-order','hall'];
(async () => {
  const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  const page = await browser.newPage({viewport:{width:1920,height:1080}});
  const errors=[];
  page.on('pageerror', e => errors.push(e.message));
  const click = (a,v,root=page) => root.locator(`[data-action="${a}"]${v===undefined?'':`[data-value="${v}"]`}`).filter({visible:true}).first().click();
  const state = () => page.evaluate(() => window.demo.snapshot());
  const orderState = async () => {
    const { category, catalogMode, operationsOpen, ...order } = await state();
    return order;
  };
  const operationsToggle = () => page.locator('button[data-action="toggle-operations"]');
  const operationsPanel = () => page.locator('#operations-panel.operations-panel');
  const operationsRail = () => page.locator('.operations-rail');
  const railCommand = id => operationsRail().locator(`button[data-action="rail-command"][data-value="${id}"]`);
  const settle = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  async function assertOperations(expanded) {
    await settle();
    const toggle = operationsToggle(), panel = operationsPanel(), rail=operationsRail();
    const receiptHeader=page.locator('.receipt-panel .receipt-compact-head');
    const waiter=receiptHeader.locator('.receipt-waiter');
    const guest=receiptHeader.locator('[data-action="guests"]');
    assert.equal(await waiter.count(),1,'Receipt should display the current waiter');
    assert.ok(await waiter.isVisible(),'Waiter name must remain visible on every table');
    assert.equal((await waiter.innerText()).trim().replace(/\s+/g,' '),'Ofisiant: POS');
    assert.ok(await guest.isVisible() && await guest.isEnabled(),'Guest button must stay visible and usable');
    const receiptMetrics=await receiptHeader.evaluate(node=>{
      const header=node.getBoundingClientRect();
      const guest=node.querySelector('[data-action="guests"]').getBoundingClientRect();
      const waiter=node.querySelector('.receipt-waiter').getBoundingClientRect();
      return {guestGap:header.right-guest.right,waiterFits:waiter.left>=header.left-1&&waiter.right<=header.right+1&&waiter.top>=header.top-1&&waiter.bottom<=header.bottom+1};
    });
    assert.ok(Math.abs(receiptMetrics.guestGap-8)<=1,`Guest button must retain an 8px right inset: ${receiptMetrics.guestGap}`);
    assert.ok(receiptMetrics.waiterFits,'Waiter name must fit inside receipt header without clipping');
    assert.equal((await state()).operationsOpen,expanded,'Unexpected operationsOpen in view state');
    assert.equal(await page.locator('.order-layout').getAttribute('data-operations-open'),String(expanded));
    assert.equal(await toggle.count(),1,'One persistent operations handle required');
    assert.ok(await toggle.isEnabled() && await toggle.isVisible(),'Operations handle must stay visible and usable');
    assert.equal(await toggle.getAttribute('aria-controls'),'operations-panel');
    assert.equal(await toggle.getAttribute('aria-expanded'),String(expanded));
    assert.equal(await panel.count(),1,'Operations handle must control a real panel');
    assert.equal(await panel.isVisible(),expanded,'Operation controls must only be visible when expanded');
    assert.equal(await panel.evaluate(node=>node.inert),!expanded,'Hidden operation controls must be inert');
    assert.equal((await panel.getAttribute('aria-hidden'))==='true',!expanded,'Panel accessibility state must match visibility');
    assert.equal(await rail.count(),1,'Compact operations toolbar must exist in both states');
    const affordance = await toggle.evaluate(node=>{
      const r=node.getBoundingClientRect();
      const rail=node.closest('.operations-rail')?.getBoundingClientRect();
      return {label:node.innerText.trim(), ariaLabel:node.getAttribute('aria-label'), icon:!!node.querySelector('svg'), width:r.width, height:r.height, left:r.left, right:r.right, top:r.top, bottom:r.bottom, railTop:rail?.top, railRight:rail?.right, railLeft:rail?.left, railWidth:rail?.width, railHeight:rail?.height, railBottom:rail?.bottom, viewport:[innerWidth,innerHeight]};
    });
    assert.equal(affordance.label,'','Menu hamburger must be icon-only visually');
    assert.ok(affordance.icon && affordance.ariaLabel?.trim(),'Menu hamburger must have a visible icon and an accessible name');
    assert.ok(Math.abs(affordance.width-64)<=1 && Math.abs(affordance.height-52)<=1,`Menu hamburger must be a 64×52px target: ${affordance.width}×${affordance.height}`);
    const topGap=affordance.top-affordance.railTop, rightGap=affordance.railRight-affordance.right;
    assert.ok(topGap>=4&&topGap<=6.5&&rightGap>=4.5&&rightGap<=7,`Menu hamburger must retain top/right insets of about 5–6px: ${JSON.stringify({topGap,rightGap})}`);
    assert.ok(affordance.left>=-1 && affordance.top>=-1 && affordance.right<=affordance.viewport[0]+1 && affordance.bottom<=affordance.viewport[1]+1,'Operations handle must fit the viewport');
    if (expanded) {
      assert.equal(await rail.locator('[data-action="rail-command"]').count(),0,'Expanded panel must not duplicate commands in the shortcut rail');
      assert.ok(await panel.locator('[data-action="catalog"]').isVisible(),'Expanded panel must expose operation commands');
      const headerBg=await rail.evaluate(node=>({header:getComputedStyle(node).backgroundColor,canvas:getComputedStyle(document.body).backgroundColor}));
      assert.equal(headerBg.header,headerBg.canvas,'Expanded PROMAR header must match the application canvas background');
      assert.ok(Math.abs(affordance.railHeight-64)<=1,`Expanded operations header must be 64px high: ${affordance.railHeight}`);
      assert.ok(Math.abs(affordance.railBottom-affordance.bottom-6)<=1,'Expanded header hamburger must retain its 6px bottom clearance');
      const panelRect=await panel.evaluate(node=>{const r=node.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom}});
      assert.ok(Math.abs(panelRect.top-affordance.railBottom)<=1,'Full operations body must sit directly below the header');
      assert.ok(Math.abs(panelRect.left-affordance.railLeft)<=1 && Math.abs(panelRect.right-affordance.railRight)<=1,'Expanded header and body must span the same full width');
      assert.ok(Math.abs(panelRect.right-affordance.viewport[0])<=1,'Expanded operations body must reach the screen right edge');
      const logo=rail.locator('.operations-brand-logo');
      assert.equal(await logo.count(),1,'Expanded header must contain a single PROMAR brand logo');
      assert.ok(await logo.isVisible(),'PROMAR logo must be visible when operations is open');
      const logoMetrics=await logo.evaluate(node=>{const r=node.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height,loaded:node.tagName!=='IMG'||(node.complete&&node.naturalWidth>0)}});
      assert.ok(logoMetrics.loaded && logoMetrics.width>0 && logoMetrics.height>0,'PROMAR brand artwork must load and render');
      assert.ok(logoMetrics.left>=affordance.railLeft-1 && logoMetrics.right<=affordance.left+1 && logoMetrics.top>=affordance.railTop-1 && logoMetrics.bottom<=affordance.railBottom+1,'PROMAR logo must fit to the left of the header hamburger without overlap');
    } else {
      assert.equal(await panel.locator('button:visible').count(),0,'Collapsed operation controls must not remain visible');
      assert.ok(Math.abs(affordance.railWidth-76)<=1,`Collapsed operations toolbar must be 76px wide: ${affordance.railWidth}`);
      assert.equal(await rail.locator('.operations-brand-logo:visible').count(),0,'Collapsed toolbar must hide the PROMAR logo');
      const shortcuts=await rail.locator('button[data-action="rail-command"]').evaluateAll(nodes=>nodes.map(node=>{
        const r=node.getBoundingClientRect();
        return {id:node.dataset.value,command:node.dataset.command,commandValue:node.dataset.commandValue||'',text:node.innerText.trim(),label:node.getAttribute('aria-label'),title:node.getAttribute('title'),icon:!!node.querySelector('svg'),visible:node.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}),disabled:node.disabled,width:r.width,height:r.height,top:r.top,bottom:r.bottom,left:r.left,right:r.right};
      }));
      assert.deepEqual(shortcuts.map(shortcut=>shortcut.id),railCommandIds,'Collapsed shortcut rail must contain all eleven commands in order');
      assert.ok(shortcuts[0].top-affordance.bottom>=6,'Collapsed hamburger must leave at least 6px before the first shortcut');
      let previousBottom=affordance.bottom;
      for (const shortcut of shortcuts) {
        const [action,value='']=shortcut.id.split(':');
        assert.equal(shortcut.command,action,'Shortcut dispatch must use the matching action');
        assert.equal(shortcut.commandValue,value,'Shortcut dispatch must use the matching action value');
        assert.equal(shortcut.text,'','Collapsed commands must be icon-only visually');
        assert.ok(shortcut.visible && shortcut.icon && shortcut.label?.trim() && shortcut.title?.trim(),`Shortcut ${shortcut.id} must be visible, labelled and have a tooltip`);
        assert.ok(shortcut.width>=64-0.1 && shortcut.height>=56-0.1 && shortcut.height<=72+0.1,`Shortcut ${shortcut.id} must offer a ≥64px wide, 56–72px high touch target: ${shortcut.width}×${shortcut.height}`);
        assert.ok(shortcut.top>=previousBottom-1 && shortcut.bottom<=affordance.viewport[1]+1 && shortcut.left>=-1 && shortcut.right<=affordance.viewport[0]+1,`Shortcut ${shortcut.id} overlaps another control or leaves the viewport`);
        const fullCommand=panel.locator(`[data-action="${action}"]${value?`[data-value="${value}"]`:''}`).first();
        assert.equal(shortcut.disabled,await fullCommand.isDisabled(),`Shortcut ${shortcut.id} must mirror the expanded command's disabled state`);
        previousBottom=shortcut.bottom;
      }
      assert.equal(await railCommand('catalog').getAttribute('aria-pressed'),String((await state()).catalogMode),'Collapsed Kataloq must expose its pressed state');
    }
    // Table merge and bill split each use their own recognizable symbol. Keep
    // the SVG decorative and the accessible operation name on the button.
    for(const [command,iconName,label] of [['merge','mergeTables','Başqa masa ilə birləşdir'],['split','splitReceipt','Hesabı böl']]) {
      const fullIcon=panel.locator(`[data-action="${command}"] svg[data-icon="${iconName}"]`);
      assert.equal(await fullIcon.count(),1,`Expanded ${command} must contain the dedicated ${iconName} icon`);
      assert.equal(await fullIcon.getAttribute('aria-hidden'),'true',`${command} symbol must not override the operation name`);
      const visibleHost=expanded?panel:rail;
      const namedButton=visibleHost.getByRole('button',{name:label,exact:true});
      assert.equal(await namedButton.count(),1,`${command} must retain its accessible Azerbaijani name`);
      assert.ok(await namedButton.isVisible(),`${command} accessible button must remain visible`);
      const visibleIcon=namedButton.locator(`svg[data-icon="${iconName}"]`);
      assert.equal(await visibleIcon.count(),1,`${command} shortcut must reuse its dedicated symbol`);
      assert.equal(await visibleIcon.getAttribute('aria-hidden'),'true');
      if(!expanded) assert.equal(await visibleIcon.evaluate(svg=>svg.outerHTML),await fullIcon.evaluate(svg=>svg.outerHTML),`${command} collapsed shortcut must use identical SVG markup`);
      const bounds=await visibleIcon.boundingBox(), size=expanded?22:28;
      assert.ok(bounds&&Math.abs(bounds.width-size)<=0.5&&Math.abs(bounds.height-size)<=0.5,`${command} symbol must be ${size}×${size}px in ${expanded?'expanded':'collapsed'} mode: ${JSON.stringify(bounds)}`);
    }
  }
  async function assertApprovedPalette(expanded) {
    const palette=await page.evaluate(()=>{
      const css=sel=>getComputedStyle(document.querySelector(sel));
      const head=css('.receipt-compact-head');
      const prices=[...document.querySelectorAll('.product-btn .product-price')].filter(node=>node.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})).map(node=>{
        const style=getComputedStyle(node);
        return {selected:node.closest('.product-btn').matches('.active,[aria-pressed=true]'),fill:style.backgroundColor,ink:style.color};
      });
      const railBill=document.querySelector('.rail-command[data-command="bill"]');
      return {head:head.backgroundColor,shadow:head.boxShadow,tableHead:css('.receipt-table thead').backgroundColor,prices,expandedBill:css('.operations-panel [data-action="bill"]').backgroundColor,collapsedBill:railBill?getComputedStyle(railBill).backgroundColor:null};
    });
    assert.equal(palette.head,'rgb(217, 232, 245)','Receipt heading must have a visibly differentiated blue surface');
    assert.match(palette.shadow,/inset/,'Receipt heading must have an inset bottom separating edge');
    assert.equal(palette.tableHead,'rgb(233, 242, 250)','Receipt table heading must retain its lighter blue surface');
    assert.ok(palette.prices.some(price=>price.selected)&&palette.prices.some(price=>!price.selected),'Initial product view must include ordinary and selected price badges');
    for(const price of palette.prices) {
      assert.equal(price.fill,price.selected?'rgb(8, 103, 189)':'rgb(240, 228, 211)','Price badges must distinguish selected blue from ordinary sand');
      assert.equal(price.ink,price.selected?'rgb(255, 255, 255)':'rgb(105, 81, 45)','Price badge ink must match its selected or ordinary state');
    }
    assert.equal(palette.expandedBill,'rgb(238, 232, 217)','Expanded Hesab must use the approved sand background');
    if(!expanded) assert.equal(palette.collapsedBill,'rgb(238, 232, 217)','Collapsed Hesab shortcut must use the same approved sand background');
  }
  async function readOperationsContext() {
    const {operationsOpen,...snapshot}=await state();
    const layout=await page.evaluate(()=>{
      const catalog=document.querySelector('.catalog-panel');
      const receipt=document.querySelector('.receipt-panel');
      const grid=document.querySelector('#product-grid');
      const categories=document.querySelector('#category-grid');
      const ledger=document.querySelector('.receipt-table-wrap');
      const toggle=document.querySelector('[data-action="toggle-operations"]').getBoundingClientRect();
      return {
        mode:catalog.dataset.menuMode,
        products:[...catalog.querySelectorAll('.product-btn')].map(node=>node.dataset.value),
        activeCategories:[...catalog.querySelectorAll('[data-action="category"][aria-pressed="true"]')].map(node=>node.dataset.value),
        catalogWidth:catalog.getBoundingClientRect().width, receiptWidth:receipt.getBoundingClientRect().width,
        productScroll:grid?.scrollTop||0, categoryScroll:categories?.scrollTop||0, ledgerScroll:ledger.scrollTop,
        toggleLeft:toggle.left,toggleTop:toggle.top,toggleWidth:toggle.width,toggleHeight:toggle.height,
      };
    });
    return {snapshot,...layout};
  }
  async function toggleOperations(expanded,key) {
    const before=await readOperationsContext();
    if (key) await operationsToggle().press(key);
    else await operationsToggle().click();
    await assertOperations(expanded);
    assert.ok(await operationsToggle().evaluate(node=>document.activeElement===node),'Focus must stay on the operation handle after toggling');
    const after=await readOperationsContext();
    assert.deepEqual(after.snapshot,before.snapshot,'Opening or closing operations must never alter order or active menu state');
    assert.equal(after.mode,before.mode);
    assert.deepEqual(after.products,before.products,'Operations toggle must preserve product catalogue contents');
    assert.deepEqual(after.activeCategories,before.activeCategories,'Operations toggle must preserve category selection');
    assert.ok(Math.abs(after.receiptWidth-before.receiptWidth)<=2,'Receipt width must stay steady when the right panel toggles');
    assert.ok(expanded ? after.catalogWidth<before.catalogWidth : after.catalogWidth>before.catalogWidth,'Closing the operations panel must give back menu width');
    for (const field of ['toggleLeft','toggleTop','toggleWidth','toggleHeight']) assert.ok(Math.abs(after[field]-before[field])<=1,`Hamburger placement/touch size shifted when toggling (${field}): ${before[field]} → ${after[field]}`);
    for (const field of ['productScroll','categoryScroll','ledgerScroll']) {
      assert.ok(Math.abs(after[field]-before[field])<=2,`Operations toggle must preserve ${field}: ${before[field]} → ${after[field]}`);
    }
  }
  async function ensureOperationsOpen() {
    if (!(await state()).operationsOpen) await toggleOperations(true);
  }
  const categoryButtons = () => page.locator('[data-action="category"]');
  const visibleCategoryValues = () => categoryButtons().evaluateAll(buttons => buttons.filter(button => {
    const grid = button.closest('#category-grid') || button.parentElement;
    const rect = button.getBoundingClientRect(), host = grid.getBoundingClientRect();
    return button.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})
      && rect.width > 0 && rect.height > 0
      && rect.left >= Math.max(host.left,0)-2 && rect.right <= Math.min(host.right,innerWidth)+2
      && rect.top >= Math.max(host.top,0)-2 && rect.bottom <= Math.min(host.bottom,innerHeight)+2;
  }).map(button => button.dataset.value));
  const visibleCount = selector => page.locator(selector).filter({visible:true}).count();
  async function assertProductHeadingVisuallyHidden(filtered) {
    const heading=page.locator('.catalog-heading');
    assert.equal(await heading.count(),1,'Product heading must remain in the document for semantics');
    assert.equal(await page.locator('.catalog-products').getAttribute('aria-labelledby'),'category-heading');
    const metrics=await heading.evaluate(node=>{
      const style=getComputedStyle(node), r=node.getBoundingClientRect();
      return {width:r.width,height:r.height,position:style.position,clip:style.clip,clipPath:style.clipPath,ariaHidden:node.getAttribute('aria-hidden')};
    });
    assert.ok(metrics.width<=1.1 && metrics.height<=1.1 && metrics.position==='absolute' && (metrics.clip!=='auto'||metrics.clipPath!=='none'),'Product heading must be clipped to 1px out of the visible layout');
    assert.notEqual(metrics.ariaHidden,'true','Product heading must retain accessibility semantics');
    const separator=page.locator('.catalog-separator:visible');
    assert.equal(await separator.count(),filtered?1:0,'Shadow divider belongs only between categories and filtered products');
    if (filtered) {
      const divider=await separator.evaluate(node=>{
        const r=node.getBoundingClientRect(), style=getComputedStyle(node);
        const categories=document.querySelector('.catalog-categories').getBoundingClientRect();
        const products=document.querySelector('#product-grid').getBoundingClientRect();
        return {width:r.width,height:r.height,top:r.top,bottom:r.bottom,categoriesBottom:categories.bottom,productsTop:products.top,shadow:style.boxShadow,background:style.backgroundImage};
      });
      assert.ok(divider.width>0 && Math.abs(divider.height-12)<.01,`Filtered product divider must be 12px high: ${divider.height}`);
      assert.ok(Math.abs(divider.top-divider.categoriesBottom)<=1 && Math.abs(divider.bottom-divider.productsTop)<=1,'Divider must sit directly between the category and product regions');
      assert.ok(divider.shadow!=='none'||divider.background!=='none','Product divider must visually establish the shadow separation');
    }
  }
  async function assertCategoriesOnly() {
    const s = await state();
    assert.equal(await page.locator('.catalog-panel').getAttribute('data-menu-mode'),'categories');
    assert.equal(s.category,null,'Categories-only mode must clear the selected category');
    assert.equal(s.catalogMode,false,'Categories-only mode must turn off Kataloq');
    assert.equal((await visibleCategoryValues()).length,21,'All 21 category buttons must fit the category-only viewport');
    assert.equal(await visibleCount('.catalog-products'),0,'Categories-only mode hides the product section');
    assert.equal(await visibleCount('.product-btn'),0);
    assert.equal(await visibleCount('.catalog-separator'),0,'Categories-only mode must not show the product divider');
    assert.equal(await page.locator('[data-action="category"][aria-pressed="true"]').count(),0);
    assert.equal(await page.locator('[data-action="catalog"]').getAttribute('aria-pressed'),'false');
  }
  async function assertFiltered(category, count) {
    const s = await state(), visible = await visibleCategoryValues();
    assert.equal(await page.locator('.catalog-panel').getAttribute('data-menu-mode'),'filtered');
    assert.equal(s.category,category);
    assert.equal(s.catalogMode,false);
    assert.equal(visible.length,9,'Filtered mode must have a three-by-three category viewport');
    assert.ok(visible.includes(category),'Selected category must stay fully visible in its viewport');
    assert.equal(await page.locator('[data-action="category"][aria-pressed="true"]').count(),1);
    assert.equal(await page.locator(`[data-action="category"][data-value="${category}"]`).getAttribute('aria-pressed'),'true');
    assert.equal(await visibleCount('.catalog-products'),1);
    await assertProductHeadingVisuallyHidden(true);
    assert.equal(await page.locator('#category-heading').textContent(),category);
    assert.equal(await page.locator('[data-action="catalog"]').getAttribute('aria-pressed'),'false');
    if (count !== undefined) {
      assert.equal(await page.locator('.product-btn').count(),count);
      assert.equal(await page.locator('#product-count').textContent(),`${count} məhsul`);
    }
  }
  async function assertAllProducts() {
    assert.equal(await page.locator('.catalog-panel').getAttribute('data-menu-mode'),'all-products');
    assert.equal((await state()).catalogMode,true);
    assert.equal(await visibleCount('.catalog-categories'),0,'Kataloq must hide the whole category section');
    assert.equal(await visibleCount('[data-action="category"]'),0,'Category buttons must not be clickable during Kataloq mode');
    assert.equal(await visibleCount('.catalog-products'),1);
    await assertProductHeadingVisuallyHidden(false);
    assert.equal(await page.locator('.product-btn').count(),totalProducts);
    assert.equal(await page.locator('#category-heading').textContent(),'Hamısı');
    assert.equal(await page.locator('#product-count').textContent(),`${totalProducts} məhsul`);
    const toggle=page.locator('[data-action="catalog"]');
    assert.equal(await toggle.getAttribute('aria-pressed'),'true');
    if (!(await state()).operationsOpen) assert.equal(await railCommand('catalog').getAttribute('aria-pressed'),'true','Collapsed Kataloq must also be active in all-products mode');
    const pressedColors = await toggle.evaluate(node => {
      const css=getComputedStyle(node), rgb=css.backgroundColor.match(/[\d.]+/g)?.slice(0,3).map(Number);
      return {background:css.backgroundColor, lightness:rgb ? (0.2126*rgb[0]+0.7152*rgb[1]+0.0722*rgb[2])/255 : 1};
    });
    assert.ok(pressedColors.lightness<.5,`Kataloq pressed state must use a dark visible background: ${pressedColors.background}`);
  }
  async function ensureCategory(category) {
    const s=await state();
    if (s.catalogMode) await click('catalog');
    const next=await state();
    if (next.category!==category) {
      if (next.category) await click('category',next.category);
      await click('category',category);
    }
    await assertFiltered(category);
  }
  try {
    await page.goto(file+'#order');
    await page.evaluate(()=>document.fonts.ready);
    assert.equal((await state()).total,21020);
    await assertOperations(false);
    await assertApprovedPalette(false);
    // Icon shortcuts must work in the closed toolbar without making the full
    // panel appear; verify both modal and non-modal command dispatch.
    const closedOrder=await orderState();
    await railCommand('catalog').press('Enter');
    await assertAllProducts();
    await assertOperations(false);
    assert.equal(await railCommand('catalog').getAttribute('aria-pressed'),'true');
    assert.ok(await railCommand('catalog').evaluate(node=>document.activeElement===node),'Keyboard focus must survive shortcut rerender');
    assert.deepEqual(await orderState(),closedOrder,'Collapsed catalogue shortcut must not alter the order');
    await railCommand('catalog').click();
    await assertCategoriesOnly();
    await assertOperations(false);
    assert.equal(await railCommand('catalog').getAttribute('aria-pressed'),'false');
    assert.deepEqual(await orderState(),closedOrder);

    for (const [command,dialogKind] of [['bill','bill'],['payment','payment'],['merge','transfer'],['split','split'],['cancel-order','confirm']]) {
      await railCommand(command).click();
      assert.equal((await state()).modal,dialogKind,`${command} shortcut must open the correct modal`);
      assert.equal((await state()).operationsOpen,false,`${command} shortcut must not expand the full panel`);
      await click('close-modal');
      await assertOperations(false);
      assert.ok(await railCommand(command).evaluate(node=>document.activeElement===node),`Closing ${command} dialog must restore shortcut focus`);
      assert.deepEqual(await orderState(),closedOrder,`Opening and dismissing ${command} must not mutate the demo order`);
    }
    for (const [command,toastText] of [['print:kitchen','mətbəxə göndərildi'],['print:print','çap əmri hazırlandı']]) {
      await railCommand(command).click();
      assert.ok((await page.locator('#toast').innerText()).includes(toastText),`${command} must dispatch the correct demo print command`);
      assert.deepEqual(await orderState(),closedOrder);
      await assertOperations(false);
    }
    const beforeQuantity=await state(), priorSelected=beforeQuantity.rows.find(row=>row.id===beforeQuantity.selected);
    assert.ok(priorSelected,'Quantity test requires a selected row');
    await railCommand('quantity').click();
    assert.equal((await state()).modal,'numeric');
    assert.equal((await state()).operationsOpen,false);
    await click('numeric-digit','9'); await click('numeric-confirm');
    assert.equal((await state()).total,beforeQuantity.total+(9-priorSelected.qty)*priorSelected.price,'Collapsed numeric keypad must update quantity');
    await assertOperations(false);
    assert.ok(await railCommand('quantity').evaluate(node=>document.activeElement===node),'Quantity confirmation must restore shortcut focus');

    const beforeCancellation=await state();
    await railCommand('cancel-line').click();
    assert.equal((await state()).modal,'confirm');
    assert.equal((await state()).operationsOpen,false);
    await click('cancel-confirm');
    assert.equal((await state()).modal,'confirm','Cancelling via rail still requires a demo confirmation code');
    assert.equal((await state()).total,beforeCancellation.total,'Missing confirmation code must not remove the row');
    await click('confirm-digit','2'); await click('cancel-confirm');
    assert.equal((await state()).total,beforeCancellation.total-9*priorSelected.price);
    assert.ok(!(await state()).rows.some(row=>row.id===priorSelected.id),'Cancelled demo line must be removed');
    await assertOperations(false);
    await railCommand('hall').click(); assert.equal((await state()).view,'hall');
    await click('table','2'); assert.equal((await state()).total,0);
    await assertOperations(false);
    for (const id of railCommandIds) {
      const expectedEnabled=id==='catalog'||id==='hall';
      assert.equal(await railCommand(id).isEnabled(),expectedEnabled,`Empty order: shortcut ${id} has wrong disabled state`);
    }
    await railCommand('catalog').click(); await assertAllProducts(); await assertOperations(false);
    await railCommand('catalog').click(); await assertCategoriesOnly(); await assertOperations(false);
    await page.evaluate(()=>window.demo.show('order'));
    await assertOperations(false);
    // The default filtered order starts with the operation handle collapsed.
    // Both keyboard and pointer activation must preserve focus and order.
    await toggleOperations(true,'Enter');
    await assertApprovedPalette(true);
    await toggleOperations(false,'Space');
    await toggleOperations(true);
    // The order preview may start on an active category for screenshot purposes.
    // Deselect it to verify the default all-categories navigation state.
    const initialOrder = await orderState();
    const initialCategory = (await state()).category;
    if (initialCategory) await click('category',initialCategory);
    await assertCategoriesOnly();
    await toggleOperations(false);
    await assertCategoriesOnly();
    await toggleOperations(true);
    assert.deepEqual(await orderState(),initialOrder,'Deselecting a category must not mutate the order');
    const categories = await visibleCategoryValues();
    assert.equal(categories.length,21);
    const catalogPrices = [], categoryCounts = new Map();
    for (const category of categories) {
      await click('category', category);
      const expectedCount = existingCategoryCounts.get(category) ?? demoItemsPerNewlyPopulatedCategory;
      await assertFiltered(category,expectedCount);
      const cards = await page.locator('.product-btn').evaluateAll(buttons => buttons.map(button => ({
        id: button.dataset.value, source: button.dataset.priceSource,
        price: button.querySelector('.product-price')?.textContent,
        name: button.querySelector('.product-name')?.textContent,
      })));
      assert.ok(cards.length > 0,`No products for ${category}`);
      for (const card of cards) {
        assert.ok(card.id && card.name?.trim(), `Missing identity or name in ${category}`);
        assert.match(card.price || '', /^\d+,\d{2} AZN$/, `Missing price for ${card.id}`);
        assert.ok(['video','demo'].includes(card.source));
        if (!existingCategoryCounts.has(category)) assert.equal(card.source,'demo',`New product ${card.id} must be labelled as demo`);
      }
      catalogPrices.push(...cards);
      categoryCounts.set(category,cards.length);
      await click('category',category);
      await assertCategoriesOnly();
      assert.deepEqual(await orderState(),initialOrder,'Category filtering must not mutate an occupied order');
    }
    assert.equal(catalogPrices.length,totalProducts);
    assert.equal(new Set(catalogPrices.map(card => card.id)).size,totalProducts,'Each product must have a unique ID');
    assert.equal(catalogPrices.filter(card => card.source === 'demo').length,totalDemoPrices);
    await click('category','İsti yeməklər');
    await assertFiltered('İsti yeməklər',21);
    await click('catalog');
    await assertAllProducts();
    assert.deepEqual(
      await page.locator('.product-btn').evaluateAll(buttons => buttons.map(button => button.dataset.value)),
      catalogPrices.map(card => card.id),
      'All-products mode must contain exactly the products in the full category list'
    );
    assert.deepEqual(await orderState(),initialOrder,'Opening Kataloq must not mutate an occupied order');
    const lastProduct=page.locator('.product-btn').last();
    const lastId=await lastProduct.getAttribute('data-value');
    const lastPrice=Number((await lastProduct.locator('.product-price').textContent()).replace(' AZN','').replace(',',''));
    await lastProduct.scrollIntoViewIfNeeded();
    const productScrollBefore=await page.locator('#product-grid').evaluate(node=>node.scrollTop);
    assert.ok(productScrollBefore>0,'Full catalog must scroll');
    await toggleOperations(false);
    await assertAllProducts();
    await toggleOperations(true);
    await lastProduct.click();
    assert.equal((await state()).total,21020+lastPrice);
    assert.ok((await state()).rows.some(row=>row.id===lastId));
    assert.ok(Math.abs(await page.locator('#product-grid').evaluate(node=>node.scrollTop)-productScrollBefore)<=2,'Catalog scroll position changed after adding a product');
    const updatedOrder=await orderState();
    await click('catalog');
    await assertCategoriesOnly();
    assert.deepEqual(await orderState(),updatedOrder,'Closing Kataloq must not restore the old category or mutate the order');
    assert.equal((await state()).total,21020+lastPrice);
    await click('catalog'); await assertAllProducts();
    await click('catalog'); await assertCategoriesOnly();
    await click('category','Araqlar');
    await assertFiltered('Araqlar',4);
    assert.equal(await page.locator('#product-grid').evaluate(node=>node.scrollTop),0);
    await page.evaluate(()=>window.demo.show('order-open'));
    await assertOperations(true);
    await click('hall'); await click('table','2'); assert.equal((await state()).total,0);
    await assertCategoriesOnly();
    await assertOperations(false);
    await toggleOperations(true);
    assert.ok(await operationsPanel().locator('[data-action="catalog"]').isEnabled(),'Kataloq must remain accessible on an empty order');
    assert.ok(await operationsPanel().locator('[data-action="payment"]').isDisabled(),'Payment must stay disabled with no products');
    await toggleOperations(false);
    const emptyOrder=await orderState();
    for (const category of [categories[Math.floor(categories.length/2)],categories.at(-1)]) {
      await click('category',category);
      await assertFiltered(category,categoryCounts.get(category));
      assert.deepEqual(await orderState(),emptyOrder,'Selecting a middle or last category must not mutate an empty order');
      await click('category',category);
      await assertCategoriesOnly();
    }
    await click('category','İsti yeməklər'); await assertFiltered('İsti yeməklər',21);
    await ensureOperationsOpen();
    await click('catalog'); await assertAllProducts();
    assert.deepEqual(await orderState(),emptyOrder);
    await click('catalog'); await assertCategoriesOnly();
    assert.deepEqual(await orderState(),emptyOrder);
    await click('catalog'); await assertAllProducts();
    await toggleOperations(false);
    await click('product','mon-ye'); assert.equal((await state()).total,500);
    assert.ok((await state()).rows.some(row=>row.id==='mon-ye'));
    await assertOperations(false);
    await toggleOperations(true);
    await click('catalog'); await assertCategoriesOnly();
    await page.evaluate(()=>window.demo.show('order'));
    await ensureCategory('İsti yeməklər');
    assert.equal(await page.locator('[data-value="qaymaqli"] .product-price').textContent(),'10,00 AZN');
    await click('product','xengeli');
    assert.equal((await state()).total,21120);
    assert.equal((await state()).rows.find(row => row.id === 'xengeli').priceSource,'demo');
    await page.evaluate(()=>window.demo.show('order'));
    await ensureCategory('İsti yeməklər');
    const hotMenuIds = await page.locator('.product-btn').evaluateAll(buttons => buttons.map(button => button.dataset.value));
    for (const id of hotMenuIds) await click('product',id);
    const ledger=page.locator('.receipt-table-wrap');
    const scrollBefore=await ledger.evaluate(node=>node.scrollTop);
    assert.ok(scrollBefore>0,'Long order should scroll');
    await assertOperations(false);
    await toggleOperations(true);
    await toggleOperations(false);
    await ledger.hover();
    await page.mouse.wheel(0,-2000);
    await page.waitForFunction(previous=>document.querySelector('.receipt-table-wrap').scrollTop<previous,scrollBefore);
    await page.evaluate(()=>window.demo.show('order-open'));
    await assertOperations(true);
    await click('qty','10'); assert.equal((await state()).total,31020);
    await click('category','İsti içkilər'); await click('product','latte'); assert.equal((await state()).total,31720);
    await page.evaluate(()=>window.demo.show('quantity'));
    await click('numeric-digit','5'); await click('numeric-digit','2'); await click('numeric-confirm'); assert.equal((await state()).total,67020);
    await page.evaluate(()=>window.demo.show('guests')); await click('numeric-digit','8'); await click('numeric-confirm'); assert.equal((await state()).guests,8);
    await page.evaluate(()=>window.demo.show('split')); await click('transfer-save'); assert.deepEqual((await state()).tickets.map(ticket=>ticket.reduce((sum,i)=>sum+i.qty*i.price,0)),[400,500]);
    assert.equal(await page.locator('.receipt-compact-head.multiple-tickets .ticket-tabs button').count(),2);
    await click('ticket','1'); assert.equal((await state()).total,500);
    await page.evaluate(()=>window.demo.show('merge')); await click('move-all','right'); await click('transfer-save'); assert.equal((await state()).total,0);
    await click('hall'); assert.ok(await page.locator('.topbar').isVisible()); assert.ok(!(await page.locator('.statusbar').isVisible()), 'Hall must not display the demo status footer'); assert.equal(await page.locator('.hall-layout .panel-head').count(), 0, 'Hall map and summary must not reserve heading strips'); assert.equal(await page.locator('.hall-total').count(), 0, 'Hall must not reserve an aggregate total footer'); await click('table','2'); assert.equal((await state()).total,21020);
    await page.evaluate(()=>window.demo.show('cancel')); await click('confirm-digit','1'); await click('cancel-confirm'); assert.equal((await state()).total,15020);
    await page.evaluate(()=>window.demo.show('pin')); for (const number of ['1','2','3','4']) await click('pin-digit',number); await click('login'); assert.equal((await state()).view,'hall');
    // At compact touchscreen size, all three menu modes must behave the same.
    // Closing all-products resets navigation, preserving guest count, selected
    // order line, quantities and totals instead of restoring the prior category.
    await page.setViewportSize({width:1024,height:768});
    await page.evaluate(()=>window.demo.show('order'));
    await assertOperations(false);
    await ensureCategory('İsti yeməklər');
    const smallGrid=page.locator('#product-grid');
    const priorScroll=await smallGrid.evaluate(node=>{node.scrollTop=155;return node.scrollTop;});
    assert.ok(priorScroll>0);
    await toggleOperations(true);
    await toggleOperations(false);
    await toggleOperations(true);
    const preToggle=await orderState();
    await click('catalog'); await assertAllProducts();
    assert.deepEqual(await orderState(),preToggle,'Opening Kataloq must not alter the occupied order');
    await click('catalog'); await assertCategoriesOnly();
    assert.deepEqual(await orderState(),preToggle,'Closing Kataloq must not alter the occupied order');
    await click('category',categories.at(-1));
    await assertFiltered(categories.at(-1),categoryCounts.get(categories.at(-1)));
    assert.ok((await readOperationsContext()).categoryScroll>0,'The last selected category must scroll the category viewport');
    await toggleOperations(false);
    await assertFiltered(categories.at(-1),categoryCounts.get(categories.at(-1)));
    await toggleOperations(true);
    await click('category',categories.at(-1)); await assertCategoriesOnly();
    await click('catalog'); await assertAllProducts();
    const compactLast=page.locator('.product-btn').last();
    await compactLast.scrollIntoViewIfNeeded();
    const compactBefore=await page.locator('#product-grid').evaluate(node=>node.scrollTop);
    assert.ok(compactBefore>0);
    await toggleOperations(false);
    await assertAllProducts();
    await toggleOperations(true);
    await compactLast.click();
    assert.ok(Math.abs(await page.locator('#product-grid').evaluate(node=>node.scrollTop)-compactBefore)<=2,'Compact catalog must preserve scroll when adding an item');
    assert.deepEqual(errors,[]);
    console.log(`PASS: collapsible right operations, compact icon-only accessible hamburger and eleven functional shortcuts with labels/tooltips/disabled states, keyboard/focus, retained order/menu/scroll in all three menu modes on occupied and empty tables, all 21 populated categories, selected 3×3 category viewport, dark Kataloq toggle, all ${totalProducts} products (${totalDemoPrices} demo-priced), demo prices, quantity, guests, split, transfer, row cancellation, PIN, no page errors`);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
