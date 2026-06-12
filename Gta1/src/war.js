let activeWars = [];

// Savaş İlan Etme Fonksiyonu
function declareWar(attackerId, defenderId) {
    // Halihazırda bu savaş var mı kontrolü
    const exists = activeWars.some(w => (w.attacker === attackerId && w.defender === defenderId) || (w.attacker === defenderId && w.defender === attackerId));
    if (exists) return;

    const attacker = countries[attackerId];
    const defender = countries[defenderId];

    if(!attacker || !defender || !attacker.isAlive || !defender.isAlive) return;

    attacker.relations[defenderId] = -100;
    defender.relations[attackerId] = -100;

    if(!attacker.enemies.includes(defenderId)) attacker.enemies.push(defenderId);
    if(!defender.enemies.includes(attackerId)) defender.enemies.push(attackerId);

    activeWars.push({
        attacker: attackerId,
        defender: defenderId,
        progress: 50, // 0 defender kazanır, 100 attacker kazanır
        duration: 0
    });

    logNews(`🚨 SAVAŞ! ${attacker.name}, ${defender.name} üzerine ordu gönderdi!`, "war");
}

// Gerçek Zamanlı Savaş Çatışma Güncellemesi
function updateWars() {
    for (let i = activeWars.length - 1; i >= 0; i--) {
        const war = activeWars[i];
        const att = countries[war.attacker];
        const def = countries[war.defender];

        // Ülkelerden biri zaten haritadan silinmişse savaşı bitir
        if (!att || !def || !att.isAlive || !def.isAlive) {
            activeWars.splice(i, 1);
            continue;
        }

        // Muharebe Gücü Hesaplama Formülü: Ordu * Teknoloji Katsayısı * Ekonomik Lojistik Destek
        let attPower = att.army * att.tech * (1 + att.economy / 100000000);
        let defPower = def.army * def.tech * (1 + def.economy / 100000000);

        // Rastgele şans faktörü eklentisi
        let roll = Math.random() * (attPower + defPower);
        
        // Zayiatlar
        let attLoss = Math.floor(Math.random() * 300) + 50;
        let defLoss = Math.floor(Math.random() * 300) + 50;

        att.army = Math.max(0, att.army - attLoss);
        def.army = Math.max(0, def.army - defLoss);

        if (roll < attPower) {
            war.progress += Math.random() * 4; // Saldıran ilerliyor (Cephe değişimi)
        } else {
            war.progress -= Math.random() * 4; // Savunan püskürtüyor
        }

        war.duration++;

      // Savaş Sonuçlanma Koşulları
        if (war.progress >= 100 || def.army <= 0) {
            // Önce diziden çıkar, sonra ilhak et (Döngü güvenliği)
            activeWars.splice(i, 1);
            annexCountry(att, def);
        } else if (war.progress <= 0 || att.army <= 0) {
            activeWars.splice(i, 1);
            annexCountry(def, att);
        }

// Bir ülkeyi diğerine katma ve renk transferi (Age of Conflict mekaniği)
function annexCountry(winner, loser) {
    loser.isAlive = false;
    winner.population += loser.population;
    winner.economy += loser.economy;
    winner.army += Math.floor(loser.army * 0.2); // Kalan askerlerin bir kısmı orduya katılır

    // Coğrafi alanların sınır ve renk transferi
    loser.color = winner.color;

    // Diplomatik listeleri güncelle
    activeWars = activeWars.filter(w => w.attacker !== loser.id && w.defender !== loser.id);

logNews(`💀 HARİTADAN SİLİNDİ: ${winner.name}, ${loser.name} topraklarının tamamını ele geçirdi!`, "war");
    
    if (selectedCountryId === loser.id) {
        selectedCountryId = winner.id; // Seçimi kazanan ülkeye kaydır
        updateRightPanel(selectedCountryId);
        updateLeftPanel(selectedCountryId);
    } else if (selectedCountryId === winner.id) {
        updateRightPanel(selectedCountryId);
    }
    
    drawMap();
    }
    drawMap();
}