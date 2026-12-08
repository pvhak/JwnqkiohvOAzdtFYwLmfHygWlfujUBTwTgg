// https://jsonformatter.org/jsbeautifier

const jsonstatus = document.getElementById('jsonstatus');
const jsonsectionids = ['misc', 'aimbot', 'visuals', 'player', 'exploits', 'games'];
const itemsel = 'tr, li, .item, [data-item]';
const search = document.getElementById('search');
const sections = [...document.querySelectorAll('.doc-section')];
const links = [...document.querySelectorAll('.nav-link')];
const empty = document.getElementById('empty');
const featurecount = document.getElementById('featurecount');
let navlock = false;
let locktimer = 0;
let ticking = false;

function getitems(section) {
    return [...section.querySelectorAll(itemsel)].filter(el => !el.querySelector('th'));
}

function setactive(id) {
    links.forEach(link => link.classList.toggle('active', link.getAttribute('href') === '#' + id));
}

function spy() {
    if (navlock) return;
    const visible = sections.filter(section => section.style.display !== 'none');
    if (!visible.length) return;
    const line = 56 + innerHeight * 0.25;
    let current = visible[0];
    for (const section of visible) {
        if (section.getBoundingClientRect().top <= line) current = section;
    }
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) {
        current = visible[visible.length - 1];
    }
    setactive(current.id);
}

function filterdocs() {
    const q = search.value.trim().toLowerCase();
    let shown = 0;
    let firsttarget = null;
    sections.forEach(section => {
        const items = getitems(section);
        items.forEach(el => el.style.display = '');
        let match = !q;
        if (q) {
            const sectionhit = (section.dataset.search || '').toLowerCase().includes(q);
            const hits = items.filter(el => el.textContent.toLowerCase().includes(q));
            if (sectionhit) {
                match = true;
            } else if (hits.length) {
                match = true;
                items.forEach(el => {
                    if (!hits.some(hit => hit === el || hit.contains(el) || el.contains(hit))) el.style.display = 'none';
                });
                firsttarget = firsttarget || hits[0];
            } else {
                match = section.textContent.toLowerCase().includes(q);
            }
        }
        section.style.display = match ? '' : 'none';
        if (match) {
            shown++;
            firsttarget = firsttarget || section;
        }
    });
    links.forEach(link => {
        const section = document.getElementById(link.getAttribute('href').slice(1));
        link.style.display = section && section.style.display !== 'none' ? '' : 'none';
    });
    empty.style.display = shown ? 'none' : 'block';
    if (q && firsttarget) {
        firsttarget.scrollIntoView({
            behavior: 'smooth',
            block: 'center'
        });
    }
    spy();
}
document.getElementById('brand').addEventListener('click', e => {
    e.preventDefault();
    navlock = true;
    setactive('overview');
    document.body.classList.remove('nav-open');
    clearTimeout(locktimer);
    locktimer = setTimeout(() => navlock = false, 1200);
    scrollTo({
        top: 0,
        behavior: 'smooth'
    });
});
async function loadsectiondata() {
    try {
        const response = await fetch('https://8967.vercel.app/assets/kita/sections.json');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const allsections = await response.json();
        let total = 0;
        let loaded = 0;
        for (const id of jsonsectionids) {
            const data = allsections[id];
            if (!data || data.id !== id || typeof data.content !== 'string') continue;
            const section = document.getElementById(id);
            if (!section) continue;
            section.innerHTML = data.content;
            section.querySelectorAll('.section-desc').forEach(el => el.remove());
            section.dataset.search = `${id} ${data.title || ''} ${data.description || ''}`;
            total += getitems(section).length;
            loaded++;
        }
        featurecount.textContent = `This documentation currently holds ${total} features/settings.`;
        featurecount.hidden = false;
        jsonstatus.classList.remove('show');
        jsonstatus.textContent = '';
        filterdocs();
    } catch (error) {
        jsonstatus.textContent = 'Failed to load sections.json';
        jsonstatus.classList.add('show');
        console.error('section data load failed:', error);
    }
}
search.addEventListener('input', filterdocs);
links.forEach(link => link.addEventListener('click', () => {
    navlock = true;
    setactive(link.getAttribute('href').slice(1));
    document.body.classList.remove('nav-open');
    clearTimeout(locktimer);
    locktimer = setTimeout(() => navlock = false, 1200);
}));
addEventListener('scrollend', () => {
    if (!navlock) return;
    clearTimeout(locktimer);
    navlock = false;
});
addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
        ticking = false;
        spy();
    });
}, {
    passive: true
});
addEventListener('resize', spy);
document.getElementById('menubtn').addEventListener('click', () => document.body.classList.toggle('nav-open'));
document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        search.focus();
    }
    if (e.key === 'Escape') {
        search.blur();
        document.body.classList.remove('nav-open');
    }
});

loadsectiondata();
spy();
