/**
 * PTA V - Gelişmiş Harita ve Görsel Motoru (V3.7 - Kesin Çizim ve URL Düzeltmesi)
 */

class GameMap {
    constructor() {
        this.mapSize = 12000;
        this.gridSize = 600;
        this.zones = {};
        this.roads = [];
        this.vehicles = [];
        this.allBuildings = [];
        this.currentRidingVehicle = null;

        // Görsel Yüklenme Takibi
        this.imagesLoaded = {
            house: false,
            gunShop: false,
            carYellow: false,
            carLambo: false,
            carTaxi: false,
            player: false,
            npcAI: false
        };

        this.images = {
            house: new Image(),
            gunShop: new Image(),
            carYellow: new Image(),
            carLambo: new Image(),
            carTaxi: new Image(),
            player: new Image(),
            npcAI: new Image()
        };

        // Onload Tetikleyicileri
        this.images.house.onload = () => { this.imagesLoaded.house = true; };
        this.images.gunShop.onload = () => { this.imagesLoaded.gunShop = true; };
        this.images.carYellow.onload = () => { this.imagesLoaded.carYellow = true; };
        this.images.carLambo.onload = () => { this.imagesLoaded.carLambo = true; };
        this.images.carTaxi.onload = () => { this.imagesLoaded.carTaxi = true; };
        this.images.player.onload = () => { this.imagesLoaded.player = true; };
        this.images.npcAI.onload = () => { this.imagesLoaded.npcAI = true; };

        // CORS Güvenlik Ayarları ve Proxy Entegrasyonu
        this.images.house.crossOrigin = "anonymous";
        this.images.house.src = 'https://corsproxy.io/?' + encodeURIComponent('https://cdn.vectorstock.com/i/500p/79/91/house-roof-textured-surface-vector-5937991.jpg');
        
        this.images.player.crossOrigin = "anonymous";
        this.images.player.src = 'https://corsproxy.io/?' + encodeURIComponent('https://dinopixel.com/preload/0723/pixel-art-1690135280.png');

        this.images.npcAI.crossOrigin = "anonymous";
        this.images.npcAI.src = 'https://corsproxy.io/?' + encodeURIComponent('https://media.moddb.com/images/games/1/25/24585/a.png');

        this.images.gunShop.crossOrigin = "anonymous";
        this.images.gunShop.src = 'https://corsproxy.io/?' + encodeURIComponent('https://png.pngtree.com/png-clipart/20220917/original/pngtree-building-top-view-png-image_8621110.png');
        
        this.images.carYellow.src = 'https://png.pngtree.com/png-vector/20240131/ourmid/pngtree-yellow-car-top-view-png-image_11524930.png';
        this.images.carLambo.src = 'https://w7.pngwing.com/pngs/546/610/png-transparent-car-lamborghini-top-compact-car-transport-vehicle-thumbnail.png';
        this.images.carTaxi.src = 'https://e7.pngegg.com/pngimages/965/189/png-clipart-car-taxi-driving-driving-car-driving-car.png';

        this.initWorld();
        this.initInteractionListeners();
    }

    initWorld() {
        for (let i = 0; i < this.mapSize; i += 400) {
            this.roads.push({ x: 0, y: i, width: this.mapSize, height: 70 });
            this.roads.push({ x: i, y: 0, width: 70, height: this.mapSize });
        }

        for (let x = 200; x < this.mapSize; x += 500) {
            for (let y = 200; y < this.mapSize; y += 500) {
                let rand = Math.random();
                let type = 'Ev';
                let imgKey = 'house';
                let w = 110, h = 110;

                if (rand > 0.88) {
                    type = 'Silah Dükkanı';
                    imgKey = 'gunShop';
                    w = 120; h = 120;
                }

                let building = {
                    id: `b_${x}_${y}`,
                    x: x + (Math.random() * 40 - 20),
                    y: y + (Math.random() * 40 - 20),
                    width: w,
                    height: h,
                    type: type,
                    imgKey: imgKey
                };
                this.allBuildings.push(building);
                this.registerToGrid(building);
            }
        }

        const carConfigs = [
            { type: 'Sarı Spor Araba', imgKey: 'carYellow', maxSpeed: 8, width: 35, height: 70 },
            { type: 'Lamborghini', imgKey: 'carLambo', maxSpeed: 12, width: 38, height: 75 },
            { type: 'Taksi', imgKey: 'carTaxi', maxSpeed: 6, width: 35, height: 70 }
        ];

        for (let i = 0; i < 140; i++) {
            let config = carConfigs[Math.floor(Math.random() * carConfigs.length)];
            this.vehicles.push({
                id: 'v_' + i,
                x: 300 + Math.random() * (this.mapSize - 600),
                y: 300 + Math.random() * (this.mapSize - 600),
                type: config.type,
                imgKey: config.imgKey,
                maxSpeed: config.maxSpeed,
                currentSpeed: 2 + Math.random() * 2,
                angle: Math.random() * Math.PI * 2,
                width: config.width,
                height: config.height,
                health: 120,
                isExploded: false
            });
        }
    }

    registerToGrid(obj) {
        let gridX = Math.floor(obj.x / this.gridSize);
        let gridY = Math.floor(obj.y / this.gridSize);
        let key = `${gridX}_${gridY}`;
        if (!this.zones[key]) this.zones[key] = [];
        this.zones[key].push(obj);
    }

    getVisibleObjects(cameraX, cameraY, viewWidth, viewHeight) {
        let visibleElements = [];
        let startGridX = Math.floor((cameraX - viewWidth / 2 - 200) / this.gridSize);
        let endGridX = Math.floor((cameraX + viewWidth / 2 + 200) / this.gridSize);
        let startGridY = Math.floor((cameraY - viewHeight / 2 - 200) / this.gridSize);
        let endGridY = Math.floor((cameraY + viewHeight / 2 + 200) / this.gridSize);

        for (let gx = startGridX; gx <= endGridX; gx++) {
            for (let gy = startGridY; gy <= endGridY; gy++) {
                let key = `${gx}_${gy}`;
                if (this.zones[key]) visibleElements.push(...this.zones[key]);
            }
        }
        return visibleElements;
    }

    initInteractionListeners() {
        window.addEventListener('keydown', (e) => {
            if (e.key.toLowerCase() === 'e') {
                if (this.currentRidingVehicle) {
                    if (typeof uiManager !== 'undefined') uiManager.player.x += 60; 
                    this.currentRidingVehicle = null;
                } else {
                    if (typeof uiManager === 'undefined') return;
                    let closeVehicle = this.vehicles.find(v => {
                        if (v.isExploded) return false;
                        let dist = Math.sqrt((v.x - uiManager.player.x) ** 2 + (v.y - uiManager.player.y) ** 2);
                        return dist < 80;
                    });
                    if (closeVehicle) this.currentRidingVehicle = closeVehicle;
                }
            }
        });
    }

    updateVehicles() {
        if (typeof uiManager === 'undefined') return;

        this.vehicles.forEach(v => {
            if (v.isExploded) return;
            if (this.currentRidingVehicle && this.currentRidingVehicle.id === v.id) {
                v.x = uiManager.player.x;
                v.y = uiManager.player.y;
                v.angle = uiManager.player.angle || v.angle;
                return;
            }
            v.x += Math.cos(v.angle) * v.currentSpeed;
            v.y += Math.sin(v.angle) * v.currentSpeed;

            if (v.x < 0 || v.x > this.mapSize || v.y < 0 || v.y > this.mapSize) {
                v.angle += Math.PI;
            }
        });

        // Akıllı Dükkan Telefon Yönetimi
        let isInsideAnyGunShop = false;
        this.allBuildings.forEach(b => {
            if (b.type === 'Silah Dükkanı') {
                let distToGunShop = Math.sqrt((b.x + b.width/2 - uiManager.player.x) ** 2 + (b.y + b.height/2 - uiManager.player.y) ** 2);
                if (distToGunShop < 70) isInsideAnyGunShop = true;
            }
        });

        if (isInsideAnyGunShop) {
            this.openWeaponMenu();
        } else {
            this.closeWeaponMenuAutomatically();
        }
    }

    openWeaponMenu() {
        const phone = document.getElementById('smartphone');
        const body = document.getElementById('appBody');
        const content = document.getElementById('phoneAppContent');

        if (phone && phone.classList.contains('phone-minimized')) {
            phone.classList.remove('phone-minimized');
            if (content) content.classList.remove('hidden');
            if (body) {
                body.innerHTML = `
                    <div style="text-align:center; color:#ffb300; font-weight:bold; margin-bottom:10px; font-family:sans-serif; font-size:14px;">AMMU-NATION</div>
                    <div style="display:flex; flex-direction:column; gap:8px;">
                        <button onclick="uiManager.selectWeapon('TABANCA');" style="padding:10px; background:#222; color:#fff; border:1px solid #ffb300; cursor:pointer; border-radius:6px; font-weight:bold;">🔫 Tabanca</button>
                        <button onclick="uiManager.selectWeapon('POMPALI');" style="padding:10px; background:#222; color:#fff; border:1px solid #ffb300; cursor:pointer; border-radius:6px; font-weight:bold;">💥 Pompalı</button>
                        <button onclick="uiManager.selectWeapon('AK47');" style="padding:10px; background:#222; color:#fff; border:1px solid #ffb300; cursor:pointer; border-radius:6px; font-weight:bold;">⚔️ AK-47</button>
                    </div>
                `;
            }
        }
    }

    closeWeaponMenuAutomatically() {
        const phone = document.getElementById('smartphone');
        const content = document.getElementById('phoneAppContent');
        if (phone && !phone.classList.contains('phone-minimized') && document.getElementById('appBody')?.innerHTML.includes('AMMU-NATION')) {
            phone.classList.add('phone-minimized'); 
            if (content) content.classList.add('hidden'); 
        }
    }
}

const gameMap = new GameMap();