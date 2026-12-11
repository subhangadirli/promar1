const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require('C:/Users/Администратор/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

const file = pathToFileURL(path.resolve(__dirname, '../../outputs/ofisiant-video-maket.html')).href;
const widths = [[1024,768], [1280,800], [1366,768], [1280,1024], [1920,1080]];
const totalProducts = 138;
const existingCategoryCounts = new Map([
  ['Araqlar', 4], ['Desertlər', 1], ['Fast food', 16], ['İsti içkilər', 8],
  ['İsti yeməklər', 21], ['Likor', 2], ['Meyvə assorti', 2],
]);
const screenshots = process.argv.includes('--screenshots');

(async () => {
  const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  const errors = [];
  try {
    const page = await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
    page.on('pageerror', e => errors.push(e.message));
    for (const [width,height] of widths) {
      const sizeLabel = `${width}x${height}`;
      const qaDir=path.join(__dirname,'qa');
      const settle = () => page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      const railToggle = page.locator('[data-action="toggle-operations"]');
      const assertProductEdges = async (label, expectScrollable=false) => {
        const geometry=await page.evaluate(() => {
          const grid=document.querySelector('.product-grid');
          const panel=document.querySelector('.catalog-panel');
          const bounds=grid.getBoundingClientRect(), panelBounds=panel.getBoundingClientRect();
          const heading=panel.querySelector('.catalog-heading'), separator=panel.querySelector('.catalog-separator');
          const headingRect=heading?.getBoundingClientRect(),separatorRect=separator?.getBoundingClientRect();
          const categoryBounds=panel.querySelector('.catalog-categories').getBoundingClientRect();
          const css=getComputedStyle(grid);
          const columns=css.gridTemplateColumns.trim().split(/\s+/).length;
          const rows=[];
          for(const button of grid.querySelectorAll('.product-btn')) {
            const r=button.getBoundingClientRect();
            if(!r.width||!r.height)continue;
            let row=rows.find(row=>Math.abs(row.top-r.top)<1);
            if(!row){row={top:r.top,cards:[]};rows.push(row);}
            row.cards.push({left:r.left,right:r.right,width:r.width});
          }
          return {
            mode:panel.dataset.menuMode,gridTop:bounds.top-panelBounds.top,gridBottom:panelBounds.bottom-bounds.bottom,
            headingLayoutHidden:!!headingRect&&headingRect.width<=1.5&&headingRect.height<=1.5&&getComputedStyle(heading).position==='absolute',
            separatorVisible:!!separatorRect&&separatorRect.width>0&&separatorRect.height>0,
            separator:separatorRect?{height:separatorRect.height,panelLeft:separatorRect.left-panelBounds.left,panelRight:panelBounds.right-separatorRect.right,categoryGap:separatorRect.top-categoryBounds.bottom,gridGap:bounds.top-separatorRect.bottom}:null,
            columns,scrollable:grid.scrollHeight>grid.clientHeight+1,
            panelLeft:bounds.left-panelBounds.left,panelRight:panelBounds.right-bounds.right,
            width:bounds.width,clientWidth:grid.clientWidth,gutter:css.scrollbarGutter,
            rows:rows.map(row=>({count:row.cards.length,left:Math.min(...row.cards.map(card=>card.left))-bounds.left,right:bounds.right-Math.max(...row.cards.map(card=>card.right)),widths:row.cards.map(card=>card.width)})),
          };
        });
        assert.ok(geometry.rows.length&&geometry.columns>=2,`Missing product grid for ${label} at ${sizeLabel}`);
        assert.ok(Math.abs(geometry.panelLeft)<=1&&Math.abs(geometry.panelRight)<=1,`Product grid does not reach both panel dividers for ${label} at ${sizeLabel}: ${JSON.stringify(geometry)}`);
        assert.ok(geometry.headingLayoutHidden,`Accessible product heading must not take up layout space for ${label} at ${sizeLabel}`);
        assert.ok(Math.abs(geometry.gridBottom)<=1,`Product grid does not use the full remaining center height for ${label} at ${sizeLabel}`);
        if(geometry.mode==='filtered') {
          const seam=geometry.separator;
          assert.ok(geometry.separatorVisible&&Math.abs(seam.height-12)<.01&&Math.abs(seam.panelLeft)<=1&&Math.abs(seam.panelRight)<=1&&Math.abs(seam.categoryGap)<=1&&Math.abs(seam.gridGap)<=1,`Filtered grid must start directly after a 12px full-width seam, not a heading or gap, for ${label} at ${sizeLabel}: ${JSON.stringify(seam)}`);
        } else {
          assert.ok(geometry.mode==='all-products'&&!geometry.separatorVisible&&Math.abs(geometry.gridTop)<=1,`All-products grid must start at the center top with no heading or seam for ${label} at ${sizeLabel}: ${JSON.stringify(geometry.separator)}`);
        }
        assert.ok(geometry.gutter==='auto'&&Math.abs(geometry.width-geometry.clientWidth)<=1,`Product grid reserves scrollbar space for ${label} at ${sizeLabel}: ${JSON.stringify(geometry)}`);
        if(expectScrollable)assert.ok(geometry.scrollable,`Expected scrollable product grid for ${label} at ${sizeLabel}`);
        for(const row of geometry.rows){
          assert.ok(Math.abs(row.left)<=1,`Product row has a left gutter for ${label} at ${sizeLabel}: ${JSON.stringify(row)}`);
          if(row.count===geometry.columns)assert.ok(Math.abs(row.right)<=1,`Full product row has a right gutter for ${label} at ${sizeLabel}: ${JSON.stringify(row)}`);
          for(const cellWidth of row.widths) assert.ok(Math.abs(cellWidth-geometry.width/geometry.columns)<=1,`Sparse or full product cell does not retain equal-width grid geometry for ${label} at ${sizeLabel}: ${JSON.stringify(row)}`);
        }
        return {columns:geometry.columns,scrollable:geometry.scrollable,firstRow:geometry.rows[0],panelLeft:geometry.panelLeft,panelRight:geometry.panelRight,headingLayoutHidden:geometry.headingLayoutHidden,gridTop:geometry.gridTop,separator:geometry.separator};
      };
      const railGeometry = () => page.evaluate(() => {
        const state = window.demo.snapshot();
        const layout = document.querySelector('.order-layout');
        const rail = layout.querySelector('.operations-panel');
        const iconRail = layout.querySelector('.operations-rail');
        const brand = iconRail.querySelector('.operations-brand-logo');
        const toggle = layout.querySelector('[data-action="toggle-operations"]');
        const receiptHead = layout.querySelector('.receipt-compact-head');
        const waiter = receiptHead.querySelector('.receipt-waiter');
        const guest = receiptHead.querySelector('.receipt-head-actions .btn');
        const rect = element => {
          const {left,top,right,bottom,width,height} = element.getBoundingClientRect();
          return {left,top,right,bottom,width,height};
        };
        const viewVisible = element => element.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}) && rect(element).width>0 && rect(element).height>0;
        const waiterRange=document.createRange();
        if(waiter)waiterRange.selectNodeContents(waiter);
        const waiterTextRects=waiter?[...waiterRange.getClientRects()].map(({left,top,right,bottom,width,height})=>({left,top,right,bottom,width,height})):[];
        const {operationsOpen,...order} = state;
        return {
          open:operationsOpen, layoutOpen:layout.dataset.operationsOpen,
          toggleExpanded:toggle.getAttribute('aria-expanded'), toggleControls:toggle.getAttribute('aria-controls'),
          toggleLabel:toggle.innerText.trim(), toggleAccessibleName:toggle.getAttribute('aria-label'), toggleHasIcon:!!toggle.querySelector('svg'),
          railId:rail.id, railInert:rail.inert,railAriaHidden:rail.getAttribute('aria-hidden'),railVisible:viewVisible(rail),
          rail:rect(rail), receipt:rect(layout.querySelector('.receipt-panel')), catalog:rect(layout.querySelector('.catalog-panel')), toggle:rect(toggle),
          toggleVisible:viewVisible(toggle), iconRail:rect(iconRail), iconRailVisible:viewVisible(iconRail),
          brand:brand?rect(brand):null,brandVisible:!!brand&&viewVisible(brand),
          brandHeaderBackground:getComputedStyle(iconRail).backgroundColor,bodyBackground:getComputedStyle(document.body).backgroundColor,
          receiptHead:rect(receiptHead),guest:rect(guest),waiter:waiter?rect(waiter):null,waiterText:waiter?.textContent.trim(),waiterVisible:!!waiter&&viewVisible(waiter),waiterTextRects,
          palette:{
            receiptHead:getComputedStyle(receiptHead).backgroundColor,
            receiptHeadShadow:getComputedStyle(receiptHead).boxShadow,
            tableHead:getComputedStyle(layout.querySelector('.receipt-table thead')).backgroundColor,
            prices:[...layout.querySelectorAll('.product-btn .product-price')].filter(viewVisible).map(price=>({selected:price.closest('.product-btn').matches('.active,[aria-pressed=true]'),fill:getComputedStyle(price).backgroundColor,ink:getComputedStyle(price).color})),
            categoryShadows:[...layout.querySelectorAll('.category-btn')].filter(viewVisible).map(button=>({name:button.dataset.value,shadow:getComputedStyle(button).boxShadow})),
            productShadows:[...layout.querySelectorAll('.product-btn')].filter(viewVisible).map(button=>({name:button.dataset.value,selected:button.matches('.active,[aria-pressed=true]'),shadow:getComputedStyle(button).boxShadow})),
            expandedBill:getComputedStyle(rail.querySelector('[data-action="bill"]')).backgroundColor,
            collapsedBill:iconRail.querySelector('[data-command="bill"]')?getComputedStyle(iconRail.querySelector('[data-command="bill"]')).backgroundColor:null,
          },
          receiptHeadButtons:[...receiptHead.querySelectorAll('button')].filter(viewVisible).map(rect),
          commands:[...iconRail.querySelectorAll('.rail-command')].map(button=>({
            action:button.dataset.action,command:button.dataset.command,commandValue:button.dataset.commandValue,name:button.getAttribute('aria-label')||button.title,
            text:button.innerText.trim(),hasIcon:!!button.querySelector('svg'),icon:button.querySelector('svg')?rect(button.querySelector('svg')):null,visible:viewVisible(button),rect:rect(button),
          })),
          bodyOverflow:document.documentElement.scrollWidth>innerWidth || document.documentElement.scrollHeight>innerHeight,
          order,
          visibleRailControls:[...rail.querySelectorAll('button')].filter(viewVisible).length,
        };
      });
      const assertRail = (geometry, open) => {
        assert.equal(geometry.open,open,`Incorrect operations state at ${sizeLabel}`);
        assert.equal(geometry.layoutOpen,String(open),`Incorrect operations layout state at ${sizeLabel}`);
        assert.equal(geometry.toggleExpanded,String(open),`Incorrect accessible expanded indicator at ${sizeLabel}`);
        assert.equal(geometry.toggleControls,geometry.railId,`Toggle does not reference the operation panel at ${sizeLabel}`);
        assert.equal(geometry.railId,'operations-panel',`Unexpected operations panel identifier at ${sizeLabel}`);
        assert.ok(geometry.toggleVisible && geometry.toggle.width>=64 && Math.abs(geometry.toggle.height-52)<=1,`Operations toggle is not a visible 64×52 touch target at ${sizeLabel}`);
        assert.ok(geometry.toggleAccessibleName?.trim() && geometry.toggleHasIcon && !geometry.toggleLabel,`Operations toggle should have an icon and accessible name but no visible text at ${sizeLabel}`);
        if (!open) assert.match(geometry.toggleAccessibleName,/əməliyyat/i,`Collapsed rail must be identifiable as operations at ${sizeLabel}`);
        assert.ok(geometry.iconRailVisible && Math.abs(geometry.iconRail.top-geometry.receipt.top)<=1 && Math.abs(geometry.iconRail.right-width)<=1,`Operations rail/header must remain at top and flush with the screen's right edge at ${sizeLabel}`);
        assert.ok(geometry.iconRail.left>=geometry.catalog.right-1 && geometry.iconRail.top>=-1 && geometry.iconRail.bottom<=height+1,`Operations rail/header is not fully visible at the right edge at ${sizeLabel}`);
        const rightGap=geometry.iconRail.right-geometry.toggle.right,topGap=geometry.toggle.top-geometry.iconRail.top;
        assert.ok(geometry.toggle.left>=geometry.iconRail.left-1&&rightGap>=4.5&&rightGap<=7&&topGap>=4&&topGap<=6.5&&geometry.toggle.bottom<=geometry.iconRail.bottom+1,`Hamburger toggle must retain top-right insets of about 5–6px at ${sizeLabel}: ${JSON.stringify({topGap,rightGap})}`);
        assert.ok(Math.abs(geometry.receiptHead.right-geometry.guest.right-8)<=1,`Guest button must retain an 8px gap from the catalog divider at ${sizeLabel}`);
        assert.ok(geometry.waiterVisible&&/Ofisiant\s*:\s*POS/i.test(geometry.waiterText||'')&&geometry.waiterTextRects.length>0,`Receipt header must display the current waiter at ${sizeLabel}`);
        const wh=geometry.receiptHead;
        for(const r of geometry.waiterTextRects){
          assert.ok(r.width>0&&r.height>0&&r.left>=wh.left-1&&r.right<=wh.right+1&&r.top>=wh.top-1&&r.bottom<=wh.bottom+1,`Waiter name is clipped by the receipt header at ${sizeLabel}: ${JSON.stringify(r)}`);
          assert.ok(geometry.receiptHeadButtons.every(b=>Math.min(r.right,b.right)-Math.max(r.left,b.left)<=1||Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)<=1),`Waiter name overlaps a receipt header button at ${sizeLabel}`);
        }
        assert.ok(!geometry.bodyOverflow && geometry.receipt.right<=geometry.catalog.left+1,`Rail state causes page overflow or content overlap at ${sizeLabel}: ${JSON.stringify(geometry)}`);
        assert.equal(geometry.railVisible,open,`Operation panel visibility incorrect at ${sizeLabel}`);
        assert.equal(geometry.railInert,!open,`Collapsed controls must be inert at ${sizeLabel}`);
        assert.equal(geometry.railAriaHidden==='true',!open,`Operation panel accessibility visibility incorrect at ${sizeLabel}`);
        assert.ok(geometry.rail.width>0&&geometry.rail.height>0,`Hidden operation panel should remain measurable at ${sizeLabel}`);
        if (open) {
          assert.ok(Math.abs(geometry.iconRail.height-64)<=1,`Expanded operations header does not retain its 64px height at ${sizeLabel}`);
          assert.ok(Math.abs(geometry.iconRail.bottom-geometry.toggle.bottom-6)<=1,`Expanded hamburger must retain a 6px bottom inset at ${sizeLabel}`);
          const previousPanelWidth=52+(width<=1150?Math.max(250,width*.26):width>=1760?Math.max(276,width*.20):Math.max(260,width*.21));
          assert.ok(Math.abs(geometry.rail.width-previousPanelWidth)<=1,`Expanded panel width should remain unchanged after enlarging collapsed controls at ${sizeLabel}`);
          assert.ok(geometry.visibleRailControls>0 && Math.abs(geometry.rail.left-geometry.catalog.right)<=1 && Math.abs(geometry.rail.left-geometry.iconRail.left)<=1 && Math.abs(geometry.rail.right-geometry.iconRail.right)<=1 && Math.abs(geometry.rail.width-geometry.iconRail.width)<=1 && Math.abs(geometry.rail.top-geometry.iconRail.bottom)<=1 && Math.abs(geometry.rail.bottom-geometry.receipt.bottom)<=1,`Expanded panel must fill the right column underneath its header without a side strip or overlap at ${sizeLabel}: ${JSON.stringify({rail:geometry.rail,header:geometry.iconRail})}`);
          assert.ok(geometry.brandVisible&&geometry.brand.left>=geometry.iconRail.left-1&&geometry.brand.right<=geometry.toggle.left+1&&geometry.brand.top>=geometry.iconRail.top-1&&geometry.brand.bottom<=geometry.iconRail.bottom+1,`Official PROMAR logo must be visible in the expanded header without overlapping menu at ${sizeLabel}`);
          assert.equal(geometry.brandHeaderBackground,geometry.bodyBackground,`Expanded PROMAR logo header must match the overall canvas background at ${sizeLabel}`);
          assert.equal(geometry.commands.length,0,`Expanded header should not contain shortcut icons at ${sizeLabel}`);
        } else {
          assert.ok(Math.abs(geometry.iconRail.width-76)<=1&&Math.abs(geometry.iconRail.bottom-geometry.receipt.bottom)<=1,`Collapsed operation strip does not preserve its full-height 76px geometry at ${sizeLabel}`);
          assert.ok(!geometry.brandVisible,`PROMAR logo should not crowd the collapsed icon strip at ${sizeLabel}`);
          assert.equal(geometry.visibleRailControls,0,`Hidden controls still visible at ${sizeLabel}`);
          assert.ok(Math.abs(geometry.catalog.right-geometry.iconRail.left)<=1,`Closed operation panel leaves empty horizontal area at ${sizeLabel}`);
          assert.equal(geometry.commands.length,11,`Collapsed rail must expose all 11 icon commands at ${sizeLabel}`);
          assert.ok(geometry.commands[0].rect.top-geometry.toggle.bottom>=6,`Collapsed hamburger must leave at least 6px before the first shortcut at ${sizeLabel}`);
          assert.equal(new Set(geometry.commands.map(command=>`${command.command}:${command.commandValue??''}`)).size,11,`Collapsed rail contains duplicate icon commands at ${sizeLabel}`);
          let previousBottom=geometry.toggle.bottom;
          for(const command of geometry.commands){
            const r=command.rect;
            assert.ok(command.action==='rail-command' && command.command && command.name?.trim() && !command.text && command.hasIcon,`Rail command must have one named icon-only button at ${sizeLabel}: ${JSON.stringify(command)}`);
            assert.ok(command.visible&&r.width>=64&&r.height>=56&&r.top>=previousBottom-1&&r.left>=geometry.iconRail.left-1&&r.right<=geometry.iconRail.right+1&&r.bottom<=geometry.iconRail.bottom+1,`Enlarged rail command clipped, overlapped or below 64×56 at ${sizeLabel}: ${JSON.stringify(command)}`);
            assert.ok(command.icon.width>=28&&command.icon.height>=28,`Rail command icon should be at least 28×28 at ${sizeLabel}: ${JSON.stringify(command)}`);
            previousBottom=r.bottom;
          }
        }
      };
      const assertApprovedPalette = geometry => {
        const p=geometry.palette;
        assert.equal(p.receiptHead,'rgb(217, 232, 245)',`Receipt heading must have a distinguished blue surface at ${sizeLabel}`);
        assert.match(p.receiptHeadShadow,/inset/,`Receipt heading must have an inset bottom separating edge at ${sizeLabel}`);
        assert.equal(p.tableHead,'rgb(233, 242, 250)',`Receipt table heading must retain its lighter background at ${sizeLabel}`);
        assert.ok(p.prices.some(price=>price.selected)&&p.prices.some(price=>!price.selected),`Initial product display must include ordinary and selected price badges at ${sizeLabel}`);
        for(const price of p.prices) {
          assert.equal(price.fill,price.selected?'rgb(8, 103, 189)':'rgb(240, 228, 211)',`Incorrect ${price.selected?'selected blue':'ordinary sand'} price background at ${sizeLabel}`);
          assert.equal(price.ink,price.selected?'rgb(255, 255, 255)':'rgb(105, 81, 45)',`Incorrect price badge text color at ${sizeLabel}`);
        }
        assert.ok(p.categoryShadows.length>0&&p.productShadows.length>0&&p.productShadows.some(button=>button.selected),`Initial display must expose category and product cells, including the selected product, at ${sizeLabel}`);
        for(const button of [...p.categoryShadows,...p.productShadows]) {
          assert.match(button.shadow,/1px -1px 2px(?: 0px)? inset/,`Cell ${button.name} must retain its subtle inset relief without changing layout at ${sizeLabel}`);
        }
        for(const button of p.productShadows.filter(button=>button.selected)) {
          assert.match(button.shadow,/rgb\(8, 103, 189\) 0px 0px 0px 2px inset/,`Selected product ${button.name} must retain its 2px blue inset selection outline at ${sizeLabel}`);
        }
        assert.equal(p.expandedBill,'rgb(238, 232, 217)',`Expanded Hesab must use the approved sand background at ${sizeLabel}`);
        if(!geometry.open) assert.equal(p.collapsedBill,'rgb(238, 232, 217)',`Collapsed Hesab shortcut must match the approved sand background at ${sizeLabel}`);
      };
      const near=(a,b,tolerance=1)=>Math.abs(a-b)<=tolerance;
      const assertRailTransition = (closed,opened) => {
        assertRail(closed,false);
        assertRail(opened,true);
        assert.ok(near(closed.receipt.left,opened.receipt.left) && near(closed.receipt.width,opened.receipt.width) && near(closed.receipt.height,opened.receipt.height),`Opening the operation panel changed the order ledger geometry at ${sizeLabel}`);
        assert.ok(near(closed.catalog.width-opened.catalog.width,opened.rail.width-closed.iconRail.width),`Closing the operation panel failed to reclaim its full width minus the 76px icon strip at ${sizeLabel}`);
        assert.ok(near(closed.rail.left,opened.rail.left)&&near(closed.rail.right,opened.rail.right)&&near(closed.rail.top,opened.rail.top)&&near(closed.rail.bottom,opened.rail.bottom),`Hidden operations body must retain the same measurable right-column geometry as the expanded panel at ${sizeLabel}`);
        assert.ok(near(closed.toggle.right,opened.toggle.right)&&near(closed.toggle.top,opened.toggle.top)&&near(closed.toggle.width,opened.toggle.width)&&near(closed.toggle.height,opened.toggle.height),`Hamburger no longer retains the same top-right position and touch size at ${sizeLabel}`);
        assert.deepEqual(closed.order,opened.order,`Operation toggle changed order or catalog state at ${sizeLabel}`);
      };
      await page.setViewportSize({width,height});
      await page.goto(file+'#order',{waitUntil:'load'});
      await page.evaluate(() => document.fonts.ready);
      await settle();
      const initiallyClosed=await railGeometry();
      assertRail(initiallyClosed,false);
      assertApprovedPalette(initiallyClosed);
      const closedProductEdges=await assertProductEdges('initial collapsed filtered grid');
      if (screenshots) {
        fs.mkdirSync(qaDir,{recursive:true});
        await page.screenshot({path:path.join(qaDir,`pos-collapsed-${width}x${height}.png`),animations:'disabled'});
      }
      await railToggle.click();
      await settle();
      const initiallyOpened=await railGeometry();
      assertRailTransition(initiallyClosed,initiallyOpened);
      assertApprovedPalette(initiallyOpened);
      const openedProductEdges=await assertProductEdges('initial expanded filtered grid');
      await railToggle.click();
      await settle();
      const closedAgain=await railGeometry();
      assertRailTransition(closedAgain,initiallyOpened);
      assert.ok(near(closedAgain.catalog.width,initiallyClosed.catalog.width),`Closing did not restore catalog width at ${sizeLabel}`);
      await railToggle.click();
      await settle();
      const openedAgain=await railGeometry();
      assertRailTransition(closedAgain,openedAgain);
      assert.ok(near(openedAgain.catalog.width,initiallyOpened.catalog.width)&&near(openedAgain.rail.width,initiallyOpened.rail.width),`Reopening did not restore expanded geometry at ${sizeLabel}`);
      // Both named routes must also provide their documented initial state.
      await page.goto(file+'#order-open',{waitUntil:'load'});
      await page.evaluate(()=>window.demo.show('order-open'));
      await page.evaluate(() => document.fonts.ready);
      await settle();
      const openRoute=await railGeometry();
      assertRail(openRoute,true);
      const report = await page.evaluate(() => {
        const by = sel => document.querySelector(sel);
        const round = v => Math.round(v*100)/100;
        const rect = el => {
          const r = el.getBoundingClientRect();
          return {x:round(r.x), y:round(r.y), width:round(r.width), height:round(r.height), bottom:round(r.bottom), right:round(r.right)};
        };
        const rail = by('.operations-panel');
        const railRect = rail.getBoundingClientRect();
        const headerRect = by('.operations-rail').getBoundingClientRect();
        const bounds = {top:Math.max(0,railRect.top),left:Math.max(0,railRect.left),bottom:Math.min(innerHeight,railRect.bottom),right:Math.min(innerWidth,railRect.right)};
        const actionButtons = [...rail.querySelectorAll('button')].filter(b => {
          const r = b.getBoundingClientRect();
          return r.height>0 && r.width>0 && getComputedStyle(b).visibility!=='hidden';
        }).map(b => {
          const r = b.getBoundingClientRect();
          return {
            label:b.innerText.trim().replace(/\s+/g,' '),
            action:b.dataset.action,
            rect:rect(b),
            fullyVisible:r.top>=bounds.top-1.01 && r.bottom<=bounds.bottom+1.01 && r.left>=bounds.left-1.01 && r.right<=bounds.right+1.01,
            textOverflow:b.scrollHeight>b.clientHeight+2 || b.scrollWidth>b.clientWidth+2,
          };
        });
        const panel = (sel) => {
          const el = by(sel);
          return {rect:rect(el), clientHeight:el.clientHeight, scrollHeight:el.scrollHeight, overflowY:getComputedStyle(el).overflowY};
        };
        const receipt = by('.receipt-panel');
        const catalog = by('.catalog-panel');
        const receiptHead = by('.receipt-compact-head');
        const receiptHeadButtons = [...receiptHead.querySelectorAll('button')].filter(b => b.getBoundingClientRect().width > 0 && b.getBoundingClientRect().height > 0);
        const receiptWrap = by('.receipt-table-wrap').getBoundingClientRect();
        const selectedLine = by('.receipt-table-wrap tbody .selected')?.getBoundingClientRect();
        const receiptHeader = by('.receipt-table-wrap thead').getBoundingClientRect();
        const receiptR = receipt.getBoundingClientRect(), catalogR = catalog.getBoundingClientRect();
        const ledgerTableGap = round(receiptWrap.right - by('.receipt-table').getBoundingClientRect().right);
        const ledgerHasScroll = by('.receipt-table-wrap').scrollHeight > by('.receipt-table-wrap').clientHeight;
        const guestEdgeGap = round(receiptHead.getBoundingClientRect().right-by('.receipt-head-actions .btn').getBoundingClientRect().right);
        const groups = [...rail.querySelectorAll('.operation-group')].map(el=>({label:el.querySelector('.operation-label')?.textContent||'Çıxış',...rect(el)}));
        const catalogTop = by('.catalog-categories').getBoundingClientRect(), catalogBottom = by('.catalog-products').getBoundingClientRect();
        const categoryGrid = by('#category-grid');
        const categoryGridBounds = categoryGrid.getBoundingClientRect();
        const categoryRects = [...categoryGrid.querySelectorAll('button')].map(button=>button.getBoundingClientRect()).filter(r=>r.width>0&&r.height>0);
        const firstOperationsGroup = by('.operations-panel .operation-group').getBoundingClientRect();
        const productGrid = by('.product-grid').getBoundingClientRect();
        const firstProductRow = [...by('.product-grid').querySelectorAll('.product-btn')].map(button=>button.getBoundingClientRect()).filter((r,_,all)=>Math.abs(r.top-all[0].top)<1);
        const productLeftGutter=round(Math.min(...firstProductRow.map(r=>r.left))-productGrid.left);
        const productRightGutter=round(productGrid.right-Math.max(...firstProductRow.map(r=>r.right)));
        const lowestAction = Math.max(...actionButtons.map(b=>b.rect.bottom));
        return {
          viewport:`${innerWidth}x${innerHeight}`,
          bodyHorizontalOverflow:document.documentElement.scrollWidth-innerWidth,
          bodyVerticalOverflow:document.documentElement.scrollHeight-innerHeight,
          panels:{receipt:panel('.receipt-panel'),catalog:panel('.catalog-panel'),rail:panel('.operations-panel'),operationsHeader:rect(by('.operations-rail'))},
          receiptBeforeCatalog:receiptR.right<=catalogR.left+1,
          selectedLineVisible:!selectedLine || (selectedLine.top>=receiptHeader.bottom-1 && selectedLine.bottom<=receiptWrap.bottom+1),
          receiptHeaderHeight:rect(receiptHead).height,
          ledgerTableGap,ledgerHasScroll,guestEdgeGap,
          waiterName:by('.receipt-waiter').textContent.trim(),
          receiptHeaderOverflow:receiptHead.scrollWidth-receiptHead.clientWidth,
          receiptHeaderTabsFit:by('.receipt-compact-head .ticket-tabs').scrollWidth<=by('.receipt-compact-head .ticket-tabs').clientWidth+1,
          visibleReceiptHeaderButtons:receiptHeadButtons.length,
          minReceiptHeaderButtonHeight:Math.min(...receiptHeadButtons.map(b=>b.getBoundingClientRect().height)),
          catalogGroupsSeparated:catalogTop.bottom<=catalogBottom.top+1,
          categoryTopBorder:parseFloat(getComputedStyle(by('.catalog-categories')).borderTopWidth),
          categoryButtonsTotal:categoryRects.length,
          categoryButtonsFullyVisible:categoryRects.filter(r=>r.top>=categoryGridBounds.top-1&&r.bottom<=categoryGridBounds.bottom+1).length,
          categoryButtonsUniform:categoryRects.every(r=>r.height>=48&&Math.abs(r.height-categoryRects[0].height)<1&&Math.abs(r.width-categoryRects[0].width)<1),
          categoryScrollable:categoryGrid.scrollHeight>categoryGrid.clientHeight,
          categoryDividerAlignment:round(Math.abs(catalogTop.bottom-firstOperationsGroup.top)),
          productLeftGutter,productRightGutter,
          orderInsetTop:round(receiptR.top),
          orderInsetBottom:round(innerHeight-receiptR.bottom),
          fullScreenOrder:Math.abs(receiptR.top-(innerWidth>=1760?12:8))<1&&Math.abs(innerHeight-receiptR.bottom-receiptR.top)<1&&Math.abs(catalogR.top-receiptR.top)<1&&Math.abs(headerRect.top-receiptR.top)<1&&Math.abs(railRect.top-headerRect.bottom)<1&&Math.abs(railRect.bottom-receiptR.bottom)<1,
          hiddenTopbar:getComputedStyle(by('.topbar')).display==='none',
          hiddenStatusbar:getComputedStyle(by('.statusbar')).display==='none',
          hiddenOperationsHead:getComputedStyle(by('.operations-panel > .panel-head')).display==='none',
          hiddenGroupLabels:[...rail.querySelectorAll('.operation-label')].every(label=>getComputedStyle(label).display==='none'),
          noRowNavigation:!by('.row-nav')||getComputedStyle(by('.row-nav')).display==='none',
          threeColumns:Math.abs(receiptR.top-catalogR.top)<2 && Math.abs(catalogR.top-headerRect.top)<2 && Math.abs(headerRect.left-railRect.left)<=1 && Math.abs(catalogR.right-headerRect.left)<=1 && Math.abs(railRect.right-innerWidth)<=1,
          minActionButtonHeight:Math.min(...actionButtons.map(b=>b.rect.height)),
          minActionButtonWidth:Math.min(...actionButtons.map(b=>b.rect.width)),
          railButtonsTotal:actionButtons.length,
          railButtonsFullyVisible:actionButtons.filter(b=>b.fullyVisible).length,
          clippedButtons:actionButtons.filter(b=>!b.fullyVisible).map(b=>({label:b.label,action:b.action,bottom:b.rect.bottom})),
          overflowingButtons:actionButtons.filter(b=>b.textOverflow).map(b=>b.label),
          bottomRailGap:round(railRect.bottom-lowestAction),
          groupHeights:groups.map(g=>({label:g.label,height:g.height})),
          actionButtons:actionButtons.map(b=>({label:b.label,height:b.rect.height,width:b.rect.width})),
        };
      });
      assert.ok(report.fullScreenOrder && report.hiddenTopbar && report.hiddenStatusbar && report.hiddenOperationsHead && report.hiddenGroupLabels && report.noRowNavigation, `Incomplete full screen order at ${width}x${height}`);
      assert.ok(report.threeColumns && report.bodyHorizontalOverflow===0 && report.bodyVerticalOverflow===0,`Expanded order layout overlaps or scrolls at ${sizeLabel}`);
      assert.equal(report.railButtonsFullyVisible,report.railButtonsTotal,`Expanded rail clips operation buttons at ${sizeLabel}: ${JSON.stringify(report.clippedButtons)}`);
      assert.ok(report.minActionButtonWidth>=48 && report.minActionButtonHeight>=48 && !report.overflowingButtons.length,`Expanded rail has an undersized or overflowing touch target at ${sizeLabel}: ${JSON.stringify(report.overflowingButtons)}`);
      assert.ok(report.visibleReceiptHeaderButtons===2&&report.receiptHeaderTabsFit&&report.receiptHeaderOverflow===0, `Receipt header actions not fully accessible at ${width}x${height}`);
      assert.ok(Math.abs(report.guestEdgeGap-8)<=1 && (report.ledgerHasScroll || report.ledgerTableGap<1), `Guest gap must be 8px while the ledger stays flush at ${width}x${height}`);
      assert.ok(report.categoryTopBorder===2&&report.categoryButtonsFullyVisible===9&&report.categoryButtonsUniform, `Filtered category viewport size failure at ${width}x${height}`);
      assert.ok(report.categoryDividerAlignment<=1, `Category and quantity dividers misaligned at ${width}x${height}`);
      assert.ok(Math.abs(report.productLeftGutter)<=1&&Math.abs(report.productRightGutter)<=1, `Product row is not flush with both grid edges at ${width}x${height}`);
      if (screenshots) {
        fs.mkdirSync(qaDir,{recursive:true});
        await page.mouse.move(0,0);
        await page.screenshot({path:path.join(qaDir,`pos-${width}x${height}.png`),animations:'disabled'});
      }
      report.operationsToggle={closedWidth:initiallyClosed.catalog.width,openedWidth:initiallyOpened.catalog.width,railWidth:initiallyOpened.rail.width,expandedHeaderWidth:initiallyOpened.iconRail.width,expandedHeaderHeight:initiallyOpened.iconRail.height,iconRailWidth:initiallyClosed.iconRail.width,toggleWidth:initiallyClosed.toggle.width,closedCommands:initiallyClosed.commands.length,minClosedCommandWidth:Math.min(...initiallyClosed.commands.map(command=>command.rect.width)),minClosedCommandHeight:Math.min(...initiallyClosed.commands.map(command=>command.rect.height)),minClosedIconWidth:Math.min(...initiallyClosed.commands.map(command=>command.icon.width))};
      report.productEdges={closedProductEdges,openedProductEdges};
      const categoryButton = name => page.locator(`[data-action="category"][data-value="${name}"]:visible`);
      const activeCategory = () => page.locator('[data-action="category"][aria-pressed="true"]:visible');
      const catalogButton = page.locator('[data-action="catalog"]');
      const menuGeometry = () => page.evaluate(() => {
        const category = document.querySelector('.catalog-categories');
        const products = document.querySelector('.catalog-products');
        const panel = document.querySelector('.catalog-panel');
        const center = panel.getBoundingClientRect();
        const separator=panel.querySelector('.catalog-separator');
        const heading=panel.querySelector('.catalog-heading');
        const productsGrid=panel.querySelector('.product-grid');
        const group = document.querySelector('.operations-panel .operation-group').getBoundingClientRect();
        const grid = document.querySelector('#category-grid');
        const shown = el=>!!el && el.getBoundingClientRect().width>0 && el.getBoundingClientRect().height>0;
        const bounds = shown(grid) ? grid.getBoundingClientRect() : null;
        const cards = bounds ? [...grid.querySelectorAll('[data-action="category"]')].map(b=>({
          name:b.dataset.value, active:b.getAttribute('aria-pressed')==='true', rect:b.getBoundingClientRect()
        })).filter(({rect:r})=>r.width>0&&r.height>=48&&r.top>=bounds.top-1&&r.bottom<=bounds.bottom+1&&r.left>=bounds.left-1&&r.right<=bounds.right+1) : [];
        const rows=[];
        for (const card of cards) {
          let row=rows.find(r=>Math.abs(r.top-card.rect.top)<1);
          if (!row) {row={top:card.rect.top,names:[]};rows.push(row);}
          row.names.push(card.name);
        }
        const categoryRect=shown(category)?category.getBoundingClientRect():null;
        const productRect=shown(products)?products.getBoundingClientRect():null;
        const separatorRect=shown(separator)?separator.getBoundingClientRect():null;
        const headingRect=heading?.getBoundingClientRect();
        return {
          mode:panel.dataset.menuMode, categoriesVisible:!!categoryRect, productsVisible:!!productRect,
          categoryRows:rows.map(r=>r.names), categoryNames:rows.flatMap(r=>r.names),
          active:cards.filter(c=>c.active).map(c=>c.name),
          categoryFullCenter:!!categoryRect && Math.abs(categoryRect.top-center.top)<2 && Math.abs(categoryRect.bottom-center.bottom)<2,
          productFullCenter:!!productRect && Math.abs(productRect.top-center.top)<2 && Math.abs(productRect.bottom-center.bottom)<2,
          productGridFullCenter:shown(productsGrid)&&Math.abs(productsGrid.getBoundingClientRect().top-center.top)<=1&&Math.abs(productsGrid.getBoundingClientRect().bottom-center.bottom)<=1,
          separatorVisible:!!separatorRect,separatorHeight:separatorRect?.height??0,
          headingLayoutHidden:!!headingRect&&headingRect.width<=1.5&&headingRect.height<=1.5&&getComputedStyle(heading).position==='absolute',
          dividerAligned:!!categoryRect && !!productRect && Math.abs(categoryRect.bottom-group.top)<=1 && categoryRect.bottom<=productRect.top+1,
          categoryGridScroll:bounds ? grid.scrollHeight-grid.clientHeight : 0,
          bodyOverflow:document.documentElement.scrollWidth>innerWidth || document.documentElement.scrollHeight>innerHeight,
        };
      });
      const cellSizes = () => page.locator('.product-btn:visible').evaluateAll(buttons => buttons.map(button => {
        const r = button.getBoundingClientRect();
        return {width:r.width,height:r.height};
      }));
      const baseline = (await cellSizes())[0];
      assert.ok(baseline, `Missing baseline filtered tile at ${sizeLabel}`);
      const initialMenu = await menuGeometry();
      assert.ok(initialMenu.mode==='filtered'&&initialMenu.categoriesVisible&&initialMenu.productsVisible&&initialMenu.dividerAligned&&initialMenu.separatorVisible&&Math.abs(initialMenu.separatorHeight-12)<.01&&initialMenu.headingLayoutHidden&&initialMenu.categoryRows.length===3&&initialMenu.categoryRows.every(row=>row.length===3), `Invalid initial filtered mode at ${sizeLabel}`);
      const selectedRow = await page.evaluate(()=>window.demo.snapshot().selected);
      const openCategories = async () => { await activeCategory().click(); await settle(); };
      const checkAllCategories = async (expectedNames) => {
        const mode=await menuGeometry();
        assert.ok(mode.mode==='categories'&&mode.categoriesVisible&&!mode.productsVisible&&!mode.separatorVisible&&mode.categoryFullCenter&&!mode.bodyOverflow, `All-categories mode must fill center, with products and seam hidden at ${sizeLabel}: ${JSON.stringify(mode)}`);
        assert.equal(mode.categoryRows.length,7,`All categories must fit 7 rows at ${sizeLabel}`);
        assert.ok(mode.categoryRows.every(row=>row.length===3),`All category rows must have 3 columns at ${sizeLabel}`);
        assert.equal(mode.categoryNames.length,21,`All 21 categories must be visible at ${sizeLabel}`);
        assert.equal(mode.active.length,0,`No active category should remain in all-categories mode at ${sizeLabel}`);
        if (expectedNames) assert.deepEqual(mode.categoryNames,expectedNames,`All-categories order changed at ${sizeLabel}`);
        return mode.categoryNames;
      };
      await openCategories();
      const allNames=await checkAllCategories();
      const categoriesOpened=await railGeometry();
      await railToggle.click();
      await settle();
      assertRailTransition(await railGeometry(),categoriesOpened);
      await checkAllCategories(allNames);
      await railToggle.click();
      await settle();
      assertRail(await railGeometry(),true);
      await checkAllCategories(allNames);
      const expectedWindow=category=>{
        const index=allNames.indexOf(category);
        assert.ok(index>=0,`No category named ${category}`);
        const firstRow=Math.max(0,Math.min(4,Math.floor(index/3)-1));
        return allNames.slice(firstRow*3,firstRow*3+9);
      };
      const selectCategory = async name => {
        assert.ok((await menuGeometry()).categoriesVisible, `Categories not visible at ${sizeLabel}`);
        await categoryButton(name).click();
        await settle();
        const mode=await menuGeometry();
        assert.ok(mode.mode==='filtered'&&mode.categoriesVisible&&mode.productsVisible&&mode.dividerAligned&&mode.separatorVisible&&Math.abs(mode.separatorHeight-12)<.01&&mode.headingLayoutHidden&&!mode.bodyOverflow, `Invalid filtered mode for ${name} at ${sizeLabel}: ${JSON.stringify(mode)}`);
        assert.deepEqual(mode.active,[name],`Selected category incorrectly highlighted for ${name} at ${sizeLabel}`);
        assert.equal(mode.categoryRows.length,3,`Filtered mode must show 3 category rows at ${sizeLabel}`);
        assert.ok(mode.categoryRows.every(row=>row.length===3),`Filtered category rows must show 3 columns at ${sizeLabel}`);
        assert.deepEqual(mode.categoryNames,expectedWindow(name),`Category window not centered/clamped around ${name} at ${sizeLabel}`);
        return mode;
      };
      assert.equal(Math.floor(allNames.indexOf('Salatlar')/3),3,`Expected Salatlar in category row index 3 at ${sizeLabel}`);
      const middleMenu=await selectCategory('Salatlar');
      assert.deepEqual(middleMenu.categoryNames,allNames.slice(6,15),`Middle window must begin at category row index 2 at ${sizeLabel}`);
      await openCategories();
      await checkAllCategories(allNames);
      const finalMenu=await selectCategory(allNames.at(-1));
      assert.deepEqual(finalMenu.categoryNames,allNames.slice(-9),`Last window not clamped at ${sizeLabel}`);
      await openCategories();
      await checkAllCategories(allNames);
      const firstMenu=await selectCategory(allNames[0]);
      assert.deepEqual(firstMenu.categoryNames,allNames.slice(0,9),`First window not clamped at ${sizeLabel}`);
      const assertSizes=(sizes,label)=>{
        for (const size of sizes) assert.ok(Math.abs(size.width-baseline.width)<1&&Math.abs(size.height-baseline.height)<1,
          `Cell resized at ${sizeLabel} in ${label}: ${JSON.stringify(size)} vs ${JSON.stringify(baseline)}`);
      };
      const categoryCells = [];
      for (const category of allNames) {
        await openCategories();
        await checkAllCategories(allNames);
        await selectCategory(category);
        const sizes = await cellSizes();
        const count = existingCategoryCounts.get(category) ?? 6;
        assert.equal(sizes.length,count,`Incorrect product count in ${category} at ${sizeLabel}`);
        assert.equal(await page.locator('.product-btn .product-price:visible').count(),count,`Missing price badges in ${category} at ${sizeLabel}`);
        assertSizes(sizes,category);
        await assertProductEdges(`expanded ${category}`);
        categoryCells.push({category,count:sizes.length,width:sizes[0].width,height:sizes[0].height});
        if (screenshots && category==='Araqlar') {
          await page.mouse.move(0,0);
          await page.screenshot({path:path.join(qaDir,`pos-sparse-${width}x${height}.png`),animations:'disabled'});
        }
        if(category==='Araqlar'||category==='Desertlər') {
          const sparseOpened=await railGeometry();
          await railToggle.click();
          await settle();
          assertRailTransition(await railGeometry(),sparseOpened);
          await assertProductEdges(`collapsed ${category}`);
          await railToggle.click();
          await settle();
          assertRail(await railGeometry(),true);
          assertSizes(await cellSizes(),`${category} after reopening`);
        }
      }
      report.categoryCells = categoryCells;
      assert.equal(await page.evaluate(()=>window.demo.snapshot().selected),selectedRow,`Category changes affected selected order line at ${sizeLabel}`);
      await catalogButton.click();
      await settle();
      const allProductsMode=await menuGeometry();
      const allProductSizes=await cellSizes();
      assert.ok(allProductsMode.mode==='all-products'&&!allProductsMode.categoriesVisible&&allProductsMode.productsVisible&&allProductsMode.productFullCenter&&allProductsMode.productGridFullCenter&&!allProductsMode.separatorVisible&&allProductsMode.headingLayoutHidden&&!allProductsMode.bodyOverflow, `All-products mode must fill center with categories, visible heading and seam excluded at ${sizeLabel}: ${JSON.stringify(allProductsMode)}`);
      assert.equal(allProductSizes.length,totalProducts,`All-products mode must retain all ${totalProducts} products at ${sizeLabel}`);
      assert.equal(await page.locator('.product-btn .product-price:visible').count(),totalProducts,`Missing price badges in all-products mode at ${sizeLabel}`);
      assertSizes(allProductSizes,'all products');
      await assertProductEdges('expanded all products',true);
      assert.equal(await page.evaluate(()=>window.demo.snapshot().selected),selectedRow,`Catalog changes affected selected order line at ${sizeLabel}`);
      const productsOpened=await railGeometry();
      await railToggle.click();
      await settle();
      assertRailTransition(await railGeometry(),productsOpened);
      const collapsedProducts=await menuGeometry();
      assert.ok(collapsedProducts.mode==='all-products'&&!collapsedProducts.categoriesVisible&&collapsedProducts.productsVisible&&collapsedProducts.productFullCenter&&collapsedProducts.productGridFullCenter&&!collapsedProducts.separatorVisible&&collapsedProducts.headingLayoutHidden&&!collapsedProducts.bodyOverflow,`Closing operation panel disrupted catalog mode at ${sizeLabel}`);
      assert.equal((await cellSizes()).length,totalProducts,`Closing operation panel removed products at ${sizeLabel}`);
      await assertProductEdges('collapsed all products',true);
      await railToggle.click();
      await settle();
      assertRail(await railGeometry(),true);
      assertSizes(await cellSizes(),'all products after reopening operations');
      if (screenshots) {
        await page.mouse.move(0,0);
        await page.screenshot({path:path.join(qaDir,`pos-all-products-${width}x${height}.png`),animations:'disabled'});
      }
      await catalogButton.click();
      await settle();
      await checkAllCategories(allNames);
      if (screenshots) {
        await page.mouse.move(0,0);
        await page.screenshot({path:path.join(qaDir,`pos-all-categories-${width}x${height}.png`),animations:'disabled'});
      }
      report.menuModes={filtered:{rows:3,columns:3,middleWindow:middleMenu.categoryNames,lastWindow:finalMenu.categoryNames},allCategories:{rows:7,columns:3,count:allNames.length},allProducts:{count:allProductSizes.length,cell:allProductSizes[0]}};
      // Guest count gets a dedicated compact keypad, without changing the
      // quantity editor or its behavior. Exercise the actual receipt shortcut.
      const guestButton=page.locator('.receipt-compact-head [data-action="guests"]');
      const guestModal=page.locator('dialog.modal.numeric.numeric-guests[open]');
      const guestCount=()=>page.evaluate(()=>window.demo.snapshot().guests);
      const guestGeometry=()=>guestModal.evaluate(node=>{
        const box=el=>{const r=el.getBoundingClientRect();return {width:r.width,height:r.height,top:r.top,right:r.right,bottom:r.bottom,left:r.left,overflow:el.scrollWidth-el.clientWidth}};
        const body=node.querySelector('.modal-body'), keypad=node.querySelector('.keypad-grid'), foot=node.querySelector('.modal-footer');
        const gridCSS=getComputedStyle(keypad);
        return {modal:box(node),body:box(body),bodyScroll:body.scrollHeight-body.clientHeight,readout:box(node.querySelector('.number-display')),close:box(node.querySelector('.modal-head [data-action="close-modal"]')),keys:[...keypad.querySelectorAll('button')].map(box),footer:[...foot.querySelectorAll('button')].map(box),rowGap:parseFloat(gridCSS.rowGap),columnGap:parseFloat(gridCSS.columnGap),documentOverflow:document.documentElement.scrollWidth-innerWidth,viewportHeight:innerHeight,viewportWidth:innerWidth};
      });
      const assertGuestGeometry=(g,normal=true)=>{
        assert.ok(Math.abs(g.modal.width-352)<=1&&g.modal.top>=0&&g.modal.left>=0&&g.modal.bottom<=g.viewportHeight+1&&g.modal.right<=g.viewportWidth+1,`Guest editor must fit the POS viewport at compact 352px width at ${sizeLabel}: ${JSON.stringify(g.modal)}`);
        if(normal)assert.ok(g.modal.height>=420&&g.modal.height<=465,`Guest editor normal height must remain compact at ${sizeLabel}: ${g.modal.height}`);
        assert.ok(g.documentOverflow<=1&&g.modal.overflow<=1&&g.body.overflow<=1&&g.bodyScroll<=1,`Guest editor must not introduce page overflow or internal clipping at ${sizeLabel}: ${JSON.stringify(g)}`);
        assert.ok(g.readout.height===56||Math.abs(g.readout.height-56)<=1,`Guest number readout must remain 56px high at ${sizeLabel}`);
        assert.equal(g.keys.length,12,`Guest keypad must preserve all 12 integer keys at ${sizeLabel}`);
        assert.equal(g.footer.length,3,`Guest editor must preserve all three footer actions at ${sizeLabel}`);
        assert.ok(Math.abs(g.rowGap-6)<=1&&Math.abs(g.columnGap-6)<=1,`Guest keypad must preserve its compact 6px gaps at ${sizeLabel}`);
        for(const target of [g.close,...g.keys,...g.footer]){
          assert.ok(target.width>=48&&target.height>=48&&target.left>=g.modal.left&&target.top>=g.modal.top&&target.right<=g.modal.right+1&&target.bottom<=g.modal.bottom+1&&target.overflow<=1,`Guest touch target too small, clipped or overflowing at ${sizeLabel}: ${JSON.stringify(target)}`);
        }
        assert.ok(g.keys.every(key=>Math.abs(key.height-52)<=1)&&g.footer.every(button=>Math.abs(button.height-48)<=1),`Guest keypad/footer heights must remain 52px/48px at ${sizeLabel}`);
      };
      const initialGuests=await guestCount();
      await guestButton.click(); await settle();
      assert.ok(await guestModal.isVisible(),`Guest count shortcut must open its scoped numeric dialog at ${sizeLabel}`);
      assert.equal(await guestModal.getByRole('button',{name:'Bağla',exact:true}).count(),1,`Guest close target must remain accessible at ${sizeLabel}`);
      assert.equal(await guestModal.locator('.keypad-grid [data-value=","]').count(),0,`Guest keypad must remain integer-only at ${sizeLabel}`);
      const compactGuest=await guestGeometry();
      assertGuestGeometry(compactGuest);
      if(screenshots) await page.screenshot({path:path.join(qaDir,`pos-guests-${width}x${height}.png`),animations:'disabled'});
      await guestModal.locator('.modal-footer [data-action="numeric-digit"][data-value="clear"]').click();
      await guestModal.locator('[data-action="numeric-confirm"]').click(); await settle();
      assert.ok(await guestModal.isVisible()&&await guestModal.locator('.modal-error').isVisible(),`Empty guest value must retain the editor and show its validation message at ${sizeLabel}`);
      assert.equal(await guestCount(),initialGuests,`Invalid guest count changed the order at ${sizeLabel}`);
      assertGuestGeometry(await guestGeometry(),false);
      await guestModal.locator('.keypad-grid [data-value="8"]').click();
      await guestModal.locator('[data-action="numeric-confirm"]').click();
      assert.ok(!(await guestModal.isVisible())&&await guestCount()===8,`Valid guest confirmation must update the count and close at ${sizeLabel}`);
      await guestButton.click();
      await guestModal.locator('.keypad-grid [data-value="2"]').click();
      await guestModal.locator('.modal-footer [data-action="close-modal"]').click();
      assert.ok(!(await guestModal.isVisible())&&await guestCount()===8,`Footer cancellation must leave the accepted guest count unchanged at ${sizeLabel}`);
      await guestButton.click();
      await guestModal.locator('.keypad-grid [data-value="4"]').click();
      await guestModal.locator('.modal-head [data-action="close-modal"]').click();
      assert.ok(!(await guestModal.isVisible())&&await guestCount()===8,`Header close must discard guest edits at ${sizeLabel}`);
      await page.locator('.operations-panel [data-action="quantity"]').click(); await settle();
      const quantityModal=page.locator('dialog.modal.numeric[open]');
      assert.ok(await quantityModal.isVisible()&&!(await quantityModal.evaluate(node=>node.classList.contains('numeric-guests'))),`Quantity editor must retain its separate styling at ${sizeLabel}`);
      assert.ok(Math.abs((await quantityModal.boundingBox()).width-460)<=1,`Quantity editor width must stay 460px at ${sizeLabel}`);
      await quantityModal.locator('.modal-head [data-action="close-modal"]').click();
      report.guestEditor={width:compactGuest.modal.width,height:compactGuest.modal.height,keypadHeight:compactGuest.keys[0].height,validated:true,quantityWidth:460};
      console.log(JSON.stringify(report));
    }
    if (errors.length) throw new Error(errors.join('\n'));
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
