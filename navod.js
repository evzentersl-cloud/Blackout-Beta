/* Návod pro testery: tlačítko na úvodu, otevře se i dřív, než se hra stáhne. Oba jazyky jsou tady, ne v lang.js.
   Při změně nástrojů (tester.js, hlaseni.js) nebo priorit upravit texty; **tučně** se píše hvězdičkami. */
(() => {
  const $ = id => document.getElementById(id), KEY = 'blackout-navod', T = {
    cs: {
      h: 'Návod pro testery', z: 'Zpět na úvod',
      uvod: 'Díky, že hru zkoušíš. Je to beta, takže se něco určitě pokazí, a právě to potřebujeme najít. Hraj po svém, a když něco nesedí, zmáčkni **F8**. Hlášení i výsledky pošli tomu, od koho máš odkaz na hru.',
      a: ['Začni tady', [
        'Pusť na úvodu **Zkoušku výkonu**. Hra sama projde šest míst, trvá to asi tři minuty. Na nic přitom neklikej a výsledek pošli, i když je dobrý.',
        'Potom dej **Nová hra**. Na první hraní se hodí týden. Měsíc je delší a přibude v něm velký mráz, příděly a proud jen na dvě hodiny denně.',
        '**Volná jízda** tě postaví k autu s plnou nádrží a penězi. Je na zkoušení řízení, obchodů a nakládání do kufru. Neukládá se.',
        'Hrát můžeš v prohlížeči i v nainstalované hře pro Windows. Uložené hry má každá zvlášť.',
        'V pauze (**Esc**) změníš grafiku, rozlišení, hlasy i jazyk. Ve hře pro Windows přepíná **F11** mezi oknem a celou obrazovkou.']],
      b: ['Jak napsat dobré hlášení', [
        'Zmáčkni **F8** hned, dokud je problém vidět. Bude pak i na obrázku.',
        'Napiš, co se dělo předtím, co mělo nastat a co nastalo místo toho.',
        'Přidej, jestli se to děje pokaždé, nebo jen někdy.',
        'Na každý problém udělej zvláštní hlášení.',
        'Když hra spadne, spusť ji znovu. Na úvodu pak sama nabídne hlášení o pádu.',
        'Hraj nejnovější verzi. Její číslo je na úvodu a hra tam sama ohlásí, když vyjde další.']],
      n: ['Nástroje', [
        ['F8', 'Nahlásit problém', 'Funguje ve hře i na úvodu. Napíšeš, co se stalo, a hra uloží soubor s obrázkem, údaji o počítači, naměřenými časy a místem, kde jsi. Sama nic neodesílá.'],
        ['F3', 'Co hru brzdí', 'První stisknutí ukáže FPS a jestli zdržuje procesor, nebo grafická karta. Druhé přidá paměť, čtení dat, poslední záseky a mapku toho, co se kreslí. Třetí panel zavře. Když se obraz trhá, nech panel chvíli otevřený a pak zmáčkni F8. V hlášení tak bude i čas grafické karty.'],
        ['F4', 'Pohledy na scénu', 'Každé stisknutí ukáže jiný pohled: podrobnost tvarů, hustotu trojúhelníků, velikost obrázků, kolikrát se bod kreslí a drátěný model. Šesté vrátí normální obraz. Co znamenají barvy, je napsané dole.'],
        ['F6', 'Volná kamera', 'Zastaví čas a pustí tě létat kolem: W A S D, mezerník nahoru, C dolů. X červeně ukáže věci, které hra z tvého místa vynechala. Hodí se, když něco chybí nebo mizí před očima.'],
        ['F2', 'Stíny', 'Přepíná zapnuté, zjednodušené a vypnuté stíny. Když se hra trhá, napiš, jestli vypnutí pomohlo.']],
        'F2, F3, F4 a F6 fungují jen během hraní. Na notebooku možná musíš držet i klávesu Fn.'],
      c: ['Na co se zaměřit', '', [
        '**Plynulost a načítání.** Kde se obraz trhá a kde se dlouho čeká.',
        '**Pády a slepé uličky.** Hra spadne, zasekneš se, úkol nejde dokončit nebo se nenačte uložená hra.',
        '**Věci a ovládání.** Něco nejde použít, vzít nebo odložit, nebo to dělá něco jiného, než čekáš.',
        '**Srozumitelnost.** Místa, kde nevíš, co dělat. Zapisuj si je hlavně první hodinu, potom už si jich nevšimneš.',
        '**Zábava a obtížnost.** Co je nuda, co je nefér a co moc snadné. U měsíce hlavně to, jestli není moc dlouhý.',
        '**Lidé.** Odpověď nesedí k tomu, co se stalo, nebo někdo opakuje pořád totéž.',
        '**Skutečnost.** Co by při opravdovém výpadku proudu bylo jinak.',
        '**Instalace a aktualizace ve Windows.** Jestli prošly napoprvé.']],
      d: ['Co teď neřešíme', 'O tomhle víme, nebo to teď není na řadě. Hlásit to nemusíš.', [
        '**Větší svět.** Mapu teď zvětšovat nebudeme, další města a oblasti nejsou na řadě.',
        '**Telefony a tablety.** Hra je pro počítač s klávesnicí a myší.',
        '**Fotorealistická grafika.** Lehce stylizovaný vzhled je záměr. Piš jen o tom, co vypadá rozbitě.',
        '**Modré varování Windows při instalaci.** Hra zatím nemá placený podpis. Klikni na Další informace a potom na Přesto spustit.']]
    },
    en: {
      h: 'Guide for testers', z: 'Back to the title screen',
      uvod: 'Thanks for trying the game. This is a beta, so something will break, and that is exactly what we need to find. Play it your way, and when something is off, press **F8**. Send reports and results to the person who gave you the link.',
      a: ['Start here', [
        'Run the **Performance test** on the title screen. The game goes through six places by itself in about three minutes. Don’t click anything meanwhile, and send the result even if it is good.',
        'Then start a **New game**. A week is best for your first go. The month is longer and adds deep frost, rations and power for only two hours a day.',
        '**Free drive** puts you next to a car with a full tank and money. Use it to try driving, the shops and loading the boot. It is not saved.',
        'You can play in the browser or in the installed game for Windows. Each keeps its own saved games.',
        'The pause menu (**Esc**) has graphics, resolution, voices and language. In the game for Windows, **F11** switches between a window and full screen.']],
      b: ['How to write a good report', [
        'Press **F8** right away, while you can still see the problem. It will then be in the picture too.',
        'Write what was going on before, what should have happened and what happened instead.',
        'Add whether it happens every time or only sometimes.',
        'Make a separate report for each problem.',
        'If the game crashes, start it again. The title screen will then offer a crash report by itself.',
        'Play the latest version. Its number is on the title screen, and the game tells you there when a new one is out.']],
      n: ['Tools', [
        ['F8', 'Report a problem', 'Works in the game and on the title screen. You write what happened and the game saves a file with a picture, details of your computer, measured times and the place where you are. It sends nothing by itself.'],
        ['F3', 'What limits the game', 'The first press shows FPS and whether the processor or the graphics card is the slow part. The second adds memory, data loading, the latest stutters and a map of what is being drawn. The third closes the panel. When the picture stutters, leave the panel open for a while and then press F8, so that the report includes graphics card times.'],
        ['F4', 'Views of the scene', 'Each press shows another view: shape detail, triangle density, texture size, how many times a pixel is drawn, and wireframe. The sixth brings back the normal picture. The colours are explained at the bottom.'],
        ['F6', 'Free camera', 'Stops time and lets you fly around: W A S D, Space up, C down. X shows in red what the game left out from where you stand. Use it when something is missing or vanishes before your eyes.'],
        ['F2', 'Shadows', 'Switches between full shadows, simplified shadows and none. When the game stutters, write whether turning them off helped.']],
        'F2, F3, F4 and F6 only work while you are playing. On a laptop you may need to hold Fn as well.'],
      c: ['What to focus on', '', [
        '**Smoothness and loading.** Where the picture stutters and where you wait too long.',
        '**Crashes and dead ends.** The game crashes, you get stuck, a task can’t be finished or a saved game won’t load.',
        '**Objects and controls.** Something can’t be used, picked up or put down, or it does something you don’t expect.',
        '**Clarity.** Moments when you don’t know what to do. Note them mainly in the first hour, later you will stop noticing them.',
        '**Fun and difficulty.** What is boring, what is unfair and what is too easy. For the month, mainly whether it is too long.',
        '**People.** An answer doesn’t fit what happened, or someone keeps repeating the same thing.',
        '**Realism.** What would be different in a real power cut.',
        '**Installing and updating on Windows.** Whether it worked the first time.']],
      d: ['What we are not working on now', 'We know about these, or it is not their turn yet. No need to report them.', [
        '**A bigger world.** We are not making the map bigger now. More towns and areas have to wait.',
        '**Phones and tablets.** The game is for a computer with a keyboard and mouse.',
        '**Photorealistic graphics.** The slightly stylised look is on purpose. Only write about things that look broken.',
        '**The blue Windows warning during installation.** The game has no paid signature yet. Click More info and then Run anyway.']]
    }
  };
  const b = s => s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'), li = L => L.map(s => `<li>${b(s)}</li>`).join(''), btn = $('navod'); let otevreno = false;
  const zavri = () => { if (!otevreno) return; otevreno = false; if ($('nvz')) { $('panel').hidden = true; $('panel').innerHTML = ''; $('title').hidden = false; btn.focus(); } };
  const kresli = () => {
    const t = T[Lang.cur] || T.en, s = (q, c) => `<section${c ? ` class="${c}"` : ''}><h2>${q[0]}</h2>${q[1] ? `<p>${b(q[1])}</p>` : ''}<ul>${li(q[2])}</ul></section>`;
    $('panel').innerHTML = `<div class="sheet navod" data-keep><header><h1>${t.h}</h1><div>${Lang.buttons()}<button id="nvz">${t.z}</button></div></header><p class="lead">${b(t.uvod)}</p>
<div class="nv2"><section><h2>${t.a[0]}</h2><ol>${li(t.a[1])}</ol></section>${s([t.b[0], '', t.b[1]])}</div>
<section class="nvn"><h2>${t.n[0]}</h2><dl>${t.n[1].map(([k, n, p]) => `<dt>${k}</dt><dd><b>${n}</b>${p}</dd>`).join('')}</dl><p>${t.n[2]}</p></section>
<div class="nv2">${s(t.c)}${s(t.d, 'ne')}</div></div>`; $('nvz').onclick = zavri;
  };
  const otevri = () => { otevreno = true; kresli(); $('title').hidden = true; $('panel').hidden = false; $('panel').scrollTop = 0; $('nvz').focus({ preventScroll: true }); btn.classList.remove('novy'); try { localStorage.setItem(KEY, '1'); } catch (e) { /* jen zůstane zvýrazněné */ } };
  if (!btn) return; btn.onclick = otevri; try { if (!localStorage.getItem(KEY)) btn.classList.add('novy'); } catch (e) { /* bez zvýraznění */ }
  addEventListener('keydown', e => { if (otevreno && e.code === 'Escape' && $('nvz')) { e.preventDefault(); zavri(); } });
  document.addEventListener('click', e => { if (otevreno && $('nvz') && e.target.closest && e.target.closest('#panel [data-lang]')) setTimeout(() => { const y = $('panel').scrollTop; kresli(); $('panel').scrollTop = y; const q = $('panel').querySelector('[data-lang="' + Lang.cur + '"]'); if (q) q.focus({ preventScroll: true }); }, 0); });
})();
