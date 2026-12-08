dataDefault = { // data default values
    cAct: "None",

    // RESOURCES
    souls: 0,
    knowledge: 0,

    // STATS
    level: 1,
    exp: 0,
    cHp: 10,
    mHp: 10,
    hpRegen: 0.05,
    attack: 0,
    defense: 0,
    speed: 1.0,

    cEnemy: noEnemy,
    cEnemyHp: 0,
    
    u: { // UPGRADES
        soulBag: 0,
        mSoulBag: 5,
        minion: 0,
        mMinion: 3,
        forgeBlade: 0,
        chainArmor: 0
    }
};
d = dataDefault;
if(JSON.parse(localStorage.getItem('userData') != null)) loadData(false);

var $ = function(id){ return document.getElementById(id); };
var $set = function(id, txt){ return document.getElementById( id ).innerHTML = txt; };

var aSoulPT = 0;
var pSoulPT = 0;
var soulsMax = 10;

var knowledgePT = 0;

var noEnemy = new Enemy("No Enemy", 0, 0, 0, 0, 0)
var imp = new Enemy("Imp", 6, 2, 0, 1, 25);

d.cEnemy = noEnemy;
plBatTick = 0;
enBatTick = 0;

function tick(){ // runs every 0.1s
    soulsMax = 15 + (5*d.u.soulBag);
    pSoulPT = (0.05*d.u.minion);

    d.attack = (d.u.forgeBlade*2);
    d.defense = (d.u.chainArmor*0.5);
    d.mHp = format(10 * Math.pow(1.15, d.level-1), 0, false);

    $set("souls", "Souls: " + format(d.souls, 1, false) + " / " + soulsMax + " (" + format((aSoulPT+pSoulPT)*10, 1, true) + ")");
    $set("knowledge", "Knowledge: " + format(d.knowledge, 1, false) + " (" + format((knowledgePT)*10, 1, true) + ")");

    $set("level", "Level " + d.level);
    $set("exp", "Exp: " + d.exp + " / " + expNeeded(d.level));
    var avgHpChange = format((d.hpRegen - ((d.cEnemy.attack-d.defense)*d.cEnemy.speed*(1/20)))*10, 1, true);
    $set("hp", "Health: " + format(d.cHp, 1, false) + " / " + d.mHp + " (" + avgHpChange + ")");
    if(avgHpChange < 0){ $set("hp", $("hp").innerHTML + ": " + format((d.cHp / avgHpChange * -1), 0, false) + " seconds") }
    $set("attack", "Attack: " + d.attack);
    $set("defense", "Defense: " + d.defense);
    $set("speed", "Speed: " + format(d.speed, 2, false));
    $set("cAct", "Current Activity: " + d.cAct);

    $set("en name", d.cEnemy.name);
    $set("en hp", "Health: " + format(d.cEnemyHp, 1, false) + " / " + d.cEnemy.mHp);
    $set("en attack", "Attack: " + d.cEnemy.attack);
    $set("en defense", "Defense: " + d.cEnemy.defense);
    $set("en speed", "Speed: " + format(d.cEnemy.speed, 2, false));

    $set("pl battle tick", "Player: " + format(plBatTick, 0, false) + "%");
    $set("en battle tick", "Enemy: " + format(enBatTick, 0, false) + "%");

    // show/hide activities
    showHide("scavenge", true)
    showHide("fight imps", d.attack > 0)

    switch(d.cAct){
        case "Scavenge":
            aSoulPT = 0.2;
            break;
        case "Consume Souls":
            knowledgePT = 0.2;
            aSoulPT = -0.4;
            break;
        case "Fight Imps":
            fight(imp);
            break;
    }

    // show/hide upgrades
    showHide("soul bag", upCond(10, d.u.soulBag, d.u.mSoulBag));
    showHide("minion", upCond(25, d.u.minion, d.u.mMinion));
    showHide("forge blade", upCond(40, d.u.forgeBlade, 1));
    showHide("chain armor", upCond(20, d.u.chainArmor, 1) && d.level>=2);

    // set upgrade button texts
    $set("soul bag", "Soul Bag (" + buyCost(10, 1.15, d.u.soulBag) + "s) " + d.u.soulBag + "/" + d.u.mSoulBag);
    $set("minion", "Minion (" + buyCost(25, 1.15, d.u.minion) + "s) " + d.u.minion + "/" + d.u.mMinion);
    $set("forge blade", "Forge a Blade (" + buyCost(40, 1, d.u.forgeBlade) + "s, " + buyCost(10, 1, d.u.forgeBlade) + "k) " + d.u.forgeBlade + "/1");
    $set("chain armor", "Chain Armor (" + buyCost(20, 1, d.u.chainArmor) + "s, " + buyCost(20, 1, d.u.chainArmor) + "k) " + d.u.chainArmor + "/1");
    
    // gain souls
    tSoulPT = aSoulPT + pSoulPT; // total souls per tick
    if(tSoulPT >= 0){
        if(soulsMax > d.souls + tSoulPT) d.souls += tSoulPT;
        else d.souls = soulsMax;
    }else{
        if(d.souls + tSoulPT > 0) d.souls += tSoulPT;
        else{
            d.souls = 0;
            setAct("None");
        }
    }

    d.knowledge += knowledgePT;

    // regen
    if(d.mHp > d.cHp + d.hpRegen) d.cHp += d.hpRegen;
    else d.cHp = d.mHp;

    // levelling
    if(d.exp >= expNeeded(d.level)){
        d.exp -= expNeeded(d.level);
        d.level++;
    }
}

function setAct(newAct){ // set activity
    d.cAct = newAct;
    aSoulPT = 0;
    knowledgePT = 0;
    d.cEnemy = noEnemy;
    d.cEnemyHp = 0;
    plBatTick = 0;
    enBatTick = 0;
}

function buyUpg(cur, max, souls, scale, knowledge=0){
    cost = buyCost(souls, scale, cur);
    kCost = buyCost(knowledge, scale, cur);
    if(cost <= d.souls && kCost <= d.knowledge && cur < max){
        d.souls -= cost;
        d.knowledge -= kCost;
        return cur + 1;
    } else return cur;
}
function buyCost(base, scale, count){ return Math.floor(base*(Math.pow(scale, count))); }

function takeDmg(dmg){
    if(d.cHp - dmg > 0) d.cHp -= dmg;
    else{
        d.cHP = 0;
        setAct("None");
    }
}

function fight(enemy){
    if(d.cEnemy == noEnemy){
        d.cEnemy = enemy;
        d.cEnemyHp = d.cEnemy.mHp;
    } else if(d.cEnemyHp <= 0){
        d.exp += d.cEnemy.exp;
        d.cEnemy = enemy;
        d.cEnemyHp = d.cEnemy.mHp;
    } else{
        plBatTick += 5*d.speed;
        enBatTick += 5*d.cEnemy.speed;
        if(plBatTick >= 100){
            plBatTick = 0;
            d.cEnemyHp -= Math.max(0, d.attack - d.cEnemy.defense);
        }
        if(enBatTick >= 100){
            enBatTick = 0;
            takeDmg(d.cEnemy.attack - d.defense);
        }
    }
}

function expNeeded(level){ return format(100*Math.pow(1.15, level-1), 0, false); }


function showHide(id, condition){ // show or hide element based on a condition
    if(condition) $(id).style.display = "inline";
    else $(id).style.display = "none";
}
function upCond(baseCost, cur, max){ // upgrade show condition
    return !(soulsMax < baseCost || cur == max)
}

function format(num, decs, includePosSign){
    n = Number(num);
    if(includePosSign && n >= 0) return "+" + n.toFixed(decs);
    else return n.toFixed(decs);
}


// data save/load functions
function saveData(){
    const data = d;
    localStorage.setItem('userData', JSON.stringify(data));
}
function loadData(askConfirm){
    if(askConfirm){
        if(confirm("Load data?")) d = JSON.parse(localStorage.getItem('userData'));
        location.reload();
    } else d = JSON.parse(localStorage.getItem('userData'));
}
function clearData(reload){
    if(confirm("Clear all save data?")){
        localStorage.clear();
        if(reload) location.reload();
    }
}

function testMax(){
    d.u.soulBag=5;
    d.u.minion=3;
    d.u.forgeBlade=1;
    d.u.chainArmor=1;
    d.level=2;
    d.souls=40;
    d.knowledge=100;
}

// run tick every 0.1s
setInterval(tick, 100);
