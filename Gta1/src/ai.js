/**
 * PTA V - Gelişmiş Yapay Zeka Motoru (V2.1 - Yeni AI Boyut Dengesi)
 */

class AIEngine {
    constructor() {
        this.npcs = [];
        this.wantedLevel = 0;
        this.crimeScore = 0;
        this.spawnNPCs();
    }

    spawnNPCs() {
        // Dünyaya 90 adet yeni ModDB görselli AI yerleştiriliyor
        for (let i = 0; i < 90; i++) {
            this.npcs.push({
                id: 'npc_' + i,
                x: 1000 + Math.random() * 10000,
                y: 1000 + Math.random() * 10000,
                vx: 0, vy: 0,
                speed: 1.5 + Math.random() * 1,
                angle: Math.random() * Math.PI * 2,
                health: 100,
                isPolice: Math.random() > 0.82, // Şehir koruyucuları
                isDead: false,
                state: 'WANDER', 
                targetX: 0, targetY: 0,
                stateTimer: 0
            });
        }
    }

    updateNPCs(player) {
        this.npcs.forEach(npc => {
            if (npc.isDead) return;

            let distToPlayer = Math.sqrt((npc.x - player.x)**2 + (npc.y - player.y)**2);

            // Polis Takip Mekanizması
            if (npc.isPolice && this.wantedLevel > 0 && distToPlayer < 1200) {
                npc.state = 'CHASE';
            }

            if (npc.state === 'CHASE') {
                npc.angle = Math.atan2(player.y - npc.y, player.x - npc.x);
                npc.x += Math.cos(npc.angle) * (npc.speed * 1.5);
                npc.y += Math.sin(npc.angle) * (npc.speed * 1.5);

                if (distToPlayer < 40 && Math.random() > 0.94) {
                    player.health -= 4;
                    if (typeof uiManager !== 'undefined') uiManager.updateHUDValues();
                }
            } else {
                // Rastgele Dolaşma (Wander)
                npc.stateTimer--;
                if (npc.stateTimer <= 0) {
                    npc.angle = Math.random() * Math.PI * 2;
                    npc.stateTimer = 100 + Math.random() * 150;
                }
                npc.x += Math.cos(npc.angle) * npc.speed;
                npc.y += Math.sin(npc.angle) * npc.speed;
            }
        });
    }

    damageNPC(npc, amount) {
        if (npc.isDead) return;
        npc.health -= amount;
        if (npc.health <= 0) {
            npc.isDead = true;
            if (npc.isPolice) this.triggerPlayerCrime('kill_police');
            else this.triggerPlayerCrime('kill_civilian');
        } else {
            npc.state = 'CHASE'; // Hasar alınca agresifleşir
        }
    }

    triggerPlayerCrime(type) {
        if (type === 'shoot') this.crimeScore += 5;
        if (type === 'kill_civilian') this.crimeScore += 35;
        if (type === 'kill_police') this.crimeScore += 75;

        let lastStars = this.wantedLevel;
        if (this.crimeScore > 150) this.wantedLevel = 5;
        else if (this.crimeScore > 90) this.wantedLevel = 4;
        else if (this.crimeScore > 50) this.wantedLevel = 3;
        else if (this.crimeScore > 20) this.wantedLevel = 2;
        else if (this.crimeScore > 5) this.wantedLevel = 1;

        if (this.wantedLevel !== lastStars && typeof uiManager !== 'undefined') {
            uiManager.updateWantedStars(this.wantedLevel);
        }
    }
}

const aiEngine = new AIEngine();