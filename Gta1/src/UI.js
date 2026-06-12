/**
 * PTA V - Ana Kontrol ve Arayüz Motoru (V4.5 - Güvenli Çizim Döngüsü)
 */

class UIManager {
    constructor() {
        this.player = {
            x: 4000,
            y: 4000,
            health: 100,
            armor: 70,
            money: 50000,
            currentWeapon: 'YUMRUK', 
            weaponDamage: { 'YUMRUK': 15, 'TABANCA': 35, 'POMPALI': 75, 'AK47': 45 },
            weaponRange: { 'YUMRUK': 45, 'TABANCA': 300, 'POMPALI': 150, 'AK47': 400 },
            angle: 0
        };
        
        this.timeOfDay = 12;
        this.isGameStarted = false;
        this.particles = [];

        this.initDOM();
        this.initInput();
        this.startMainLoop();
    }

    initDOM() {
        this.canvas = document.getElementById('gameCanvas');
        if (this.canvas) {
            this.ctx = this.canvas.getContext('2d');
            this.resizeCanvas();
            window.addEventListener('resize', () => this.resizeCanvas());
        }
    }

    resizeCanvas() {
        if (this.canvas) {
            this.canvas.width = window.innerWidth;
            this.canvas.height = window.innerHeight;
        }
    }

    initInput() {
        this.keys = {};
        window.addEventListener('keydown', (e) => {
            const key = e.key.toLowerCase();
            this.keys[key] = true;

            // Bağımsız Telefon Açma Kapatma Tetikleyicisi (P Tuşu Fix)
            if (key === 'p') {
                this.togglePhone();
            }
            
            if (e.key === '1') this.selectWeapon('YUMRUK');
            if (e.key === '2') this.selectWeapon('TABANCA');
            if (e.key === '3') this.selectWeapon('POMPALI');
            if (e.key === '4') this.selectWeapon('AK47');
        });
        window.addEventListener('keyup', (e) => this.keys[e.key.toLowerCase()] = false);

        window.addEventListener('mousedown', (e) => {
            if (!this.isGameStarted || e.button !== 0) return;
            this.performPlayerAttack();
        });
    }

    selectWeapon(weaponName) {
        this.player.currentWeapon = weaponName;
        const hudWeapon = document.getElementById('hudWeaponName');
        if (hudWeapon) hudWeapon.innerText = weaponName;
    }

    performPlayerAttack() {
        if (typeof gameMap === 'undefined' || typeof aiEngine === 'undefined') return;

        let dmg = this.player.weaponDamage[this.player.currentWeapon];
        let range = this.player.weaponRange[this.player.currentWeapon];

        if (this.player.currentWeapon !== 'YUMRUK') {
            aiEngine.triggerPlayerCrime('shoot');
            this.createExplosionEffect(this.player.x + Math.cos(this.player.angle)*20, this.player.y + Math.sin(this.player.angle)*20, '#ffaa00', 5);
        }

        aiEngine.npcs.forEach(npc => {
            if (npc.isDead) return;
            let dist = Math.sqrt((npc.x - this.player.x) ** 2 + (npc.y - this.player.y) ** 2);
            if (dist <= range) {
                aiEngine.damageNPC(npc, dmg);
                this.createExplosionEffect(npc.x, npc.y, '#ef4444', 8); 
            }
        });

        gameMap.vehicles.forEach(v => {
            if (v.isExploded) return;
            let dist = Math.sqrt((v.x - this.player.x) ** 2 + (v.y - this.player.y) ** 2);
            if (dist <= range + 20) {
                v.health -= dmg;
                this.createExplosionEffect(v.x + v.width/2, v.y + v.height/2, '#eab308', 6); 
                if (v.health <= 0) {
                    v.isExploded = true;
                    v.currentSpeed = 0;
                    this.createExplosionEffect(v.x, v.y, '#f97316', 35);
                    if (gameMap.currentRidingVehicle && gameMap.currentRidingVehicle.id === v.id) {
                        this.player.health -= 60;
                        gameMap.currentRidingVehicle = null;
                        this.updateHUDValues();
                    }
                }
            }
        });
    }

    createExplosionEffect(x, y, color, count) {
        for (let i = 0; i < count; i++) {
            this.particles.push({
                x: x, y: y,
                vx: (Math.random() * 6 - 3),
                vy: (Math.random() * 6 - 3),
                alpha: 1,
                color: color,
                size: 2 + Math.random() * 3
            });
        }
    }

    startMainLoop() {
        const loop = () => {
            this.timeOfDay += 0.001;
            if (typeof gameMap !== 'undefined') {
                gameMap.updateVehicles();
                if (this.isGameStarted && typeof aiEngine !== 'undefined') {
                    this.handlePlayerMovement();
                    aiEngine.updateNPCs(this.player);
                }
                this.renderWorld();
            }
            requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
    }

    renderWorld() {
        if (!this.ctx || typeof gameMap === 'undefined') return;

        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        let bgAlpha = this.timeOfDay > 19 || this.timeOfDay < 6 ? 0.9 : 0.2;
        this.ctx.fillStyle = `rgba(15, 23, 42, ${bgAlpha})`;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        let camX = this.isGameStarted ? this.player.x : 4000;
        let camY = this.isGameStarted ? this.player.y : 4000;
        let offsetX = this.canvas.width / 2 - camX;
        let offsetY = this.canvas.height / 2 - camY;

        // Yollar
        this.ctx.fillStyle = '#334155';
        gameMap.roads.forEach(r => this.ctx.fillRect(r.x + offsetX, r.y + offsetY, r.width, r.height));

        // Evler
        let visibleBuildings = gameMap.getVisibleObjects(camX, camY, this.canvas.width, this.canvas.height);
        visibleBuildings.forEach(b => {
            if (gameMap.imagesLoaded[b.imgKey] && gameMap.images[b.imgKey].complete) {
                this.ctx.drawImage(gameMap.images[b.imgKey], b.x + offsetX, b.y + offsetY, b.width, b.height);
            } else {
                this.ctx.fillStyle = b.type === 'Silah Dükkanı' ? '#b91c1c' : '#7c2d12';
                this.ctx.fillRect(b.x + offsetX, b.y + offsetY, b.width, b.height);
            }
        });

        // İSTEDİĞİN MODDB URL'SİNDEN AI (NPC) ÇİZİMİ
        if (typeof aiEngine !== 'undefined' && aiEngine.npcs) {
            aiEngine.npcs.forEach(npc => {
                if (Math.sqrt((npc.x - camX)**2 + (npc.y - camY)**2) > 1000) return;

                this.ctx.save();
                this.ctx.translate(npc.x + offsetX, npc.y + offsetY);
                this.ctx.rotate(npc.angle + Math.PI/2); 

                if (npc.isDead) {
                    this.ctx.fillStyle = '#475569';
                    this.ctx.fillRect(-15, -15, 30, 30);
                    this.ctx.restore();
                    return;
                }

                if (gameMap.imagesLoaded.npcAI || gameMap.images.npcAI.complete) {
                    this.ctx.drawImage(gameMap.images.npcAI, -16, -16, 32, 32);
                    if (npc.isPolice) {
                        this.ctx.fillStyle = '#2563eb';
                        this.ctx.fillRect(-8, -20, 16, 4);
                    }
                } else {
                    this.ctx.fillStyle = npc.isPolice ? '#2563eb' : '#a855f7';
                    this.ctx.beginPath(); this.ctx.arc(0, 0, 10, 0, Math.PI * 2); this.ctx.fill();
                }
                this.ctx.restore();
            });
        }

        // Arabalar
        gameMap.vehicles.forEach(v => {
            this.ctx.save();
            this.ctx.translate(v.x + offsetX + v.width / 2, v.y + offsetY + v.height / 2);
            this.ctx.rotate(v.angle);
            if (v.isExploded) {
                this.ctx.fillStyle = '#1e293b';
                this.ctx.fillRect(-v.width / 2, -v.height / 2, v.width, v.height);
            } else if (gameMap.imagesLoaded[v.imgKey] && gameMap.images[v.imgKey].complete) {
                this.ctx.drawImage(gameMap.images[v.imgKey], -v.width / 2, -v.height / 2, v.width, v.height);
            } else {
                this.ctx.fillStyle = '#3b82f6';
                this.ctx.fillRect(-v.width / 2, -v.height / 2, v.width, v.height);
            }
            this.ctx.restore();
        });

        // Efektler
        for (let i = this.particles.length - 1; i >= 0; i--) {
            let p = this.particles[i]; p.x += p.vx; p.y += p.vy; p.alpha -= 0.02;
            if (p.alpha <= 0) { this.particles.splice(i, 1); continue; }
            this.ctx.fillStyle = p.color; this.ctx.globalAlpha = p.alpha;
            this.ctx.fillRect(p.x + offsetX, p.y + offsetY, p.size, p.size);
        }
        this.ctx.globalAlpha = 1.0;

        // İSTEDİĞİN DINOPIXEL URL'SİNDEN OYUNCU ÇİZİMİ
        if (this.isGameStarted) {
            this.ctx.save();
            this.ctx.translate(this.canvas.width / 2, this.canvas.height / 2);
            this.ctx.rotate(this.player.angle + Math.PI/2); 

            if (gameMap.imagesLoaded.player || gameMap.images.player.complete) {
                this.ctx.drawImage(gameMap.images.player, -20, -20, 40, 40);
            } else {
                this.ctx.fillStyle = '#00e676';
                this.ctx.beginPath(); this.ctx.arc(0, 0, 12, 0, Math.PI * 2); this.ctx.fill();
            }
            this.ctx.restore();
        }
    }

    handlePlayerMovement() {
        let speed = 4;
        if (typeof gameMap !== 'undefined' && gameMap.currentRidingVehicle) speed = gameMap.currentRidingVehicle.maxSpeed;

        if (this.keys['w']) { this.player.y -= speed; this.player.angle = -Math.PI / 2; }
        if (this.keys['s']) { this.player.y += speed; this.player.angle = Math.PI / 2; }
        if (this.keys['a']) { this.player.x -= speed; this.player.angle = Math.PI; }
        if (this.keys['d']) { this.player.x += speed; this.player.angle = 0; }

        if (this.keys['w'] && this.keys['d']) this.player.angle = -Math.PI / 4;
        if (this.keys['w'] && this.keys['a']) this.player.angle = -3 * Math.PI / 4;
        if (this.keys['s'] && this.keys['d']) this.player.angle = Math.PI / 4;
        if (this.keys['s'] && this.keys['a']) this.player.angle = 3 * Math.PI / 4;

        if (typeof gameMap !== 'undefined' && gameMap.currentRidingVehicle && (this.keys['w'] || this.keys['s'] || this.keys['a'] || this.keys['d'])) {
            gameMap.currentRidingVehicle.angle = this.player.angle;
        }
    }

    startGame() {
        const mainMenu = document.getElementById('mainMenu');
        if (mainMenu) mainMenu.classList.add('hidden');
        const loading = document.getElementById('loadingScreen');
        if (loading) loading.classList.remove('hidden');

        let progress = 0;
        let interval = setInterval(() => {
            progress += 25;
            if (progress >= 100) {
                clearInterval(interval);
                if (loading) loading.classList.add('hidden');
                const hud = document.getElementById('gameHUD');
                if (hud) hud.classList.remove('hidden');
                this.isGameStarted = true;
                this.updateHUDValues();
            }
            const bar = document.getElementById('progressBar');
            if (bar) bar.style.width = `${progress}%`;
        }, 30);
    }

    updateHUDValues() {
        if (!this.isGameStarted) return;
        document.getElementById('hudMoney').innerText = `$${this.player.money.toLocaleString()}`;
        document.getElementById('barHealth').style.width = `${this.player.health}%`;
        document.getElementById('barArmor').style.width = `${this.player.armor}%`;
    }

    togglePhone() { 
        const phone = document.getElementById('smartphone');
        const content = document.getElementById('phoneAppContent');
        if (!phone) return;

        if (phone.classList.contains('phone-minimized')) {
            phone.classList.remove('phone-minimized');
            if (content) content.classList.remove('hidden');
        } else {
            phone.classList.add('phone-minimized');
            if (content) content.classList.add('hidden');
        }
    }
}

const uiManager = new UIManager();