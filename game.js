// Nova Strike - Basic Game Engine
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

canvas.width = 1024;
canvas.height = 576;

// Game state
const game = {
    player: {
        x: 100,
        y: canvas.height - 100,
        width: 40,
        height: 60,
        health: 100,
        speed: 5,
        jumpPower: 15,
        isJumping: false,
        velocity: { x: 0, y: 0 },
        weapon: 'plasma'
    },
    enemies: [],
    bullets: [],
    particles: [],
    score: 0,
    keys: {},
    camera: { x: 0, y: 0 }
};

// Input handling
document.addEventListener('keydown', (e) => {
    game.keys[e.code] = true;
    
    // Special abilities
    if (e.code === 'Space') {
        shoot();
    }
    if (e.code === 'KeyX') {
        novaBlast(); // Special power
    }
});

document.addEventListener('keyup', (e) => {
    game.keys[e.code] = false;
});

// Player movement
function updatePlayer() {
    const player = game.player;
    
    // Horizontal movement
    if (game.keys['ArrowLeft'] || game.keys['KeyA']) {
        player.velocity.x = -player.speed;
    } else if (game.keys['ArrowRight'] || game.keys['KeyD']) {
        player.velocity.x = player.speed;
    } else {
        player.velocity.x *= 0.8; // Friction
    }
    
    // Jumping
    if ((game.keys['ArrowUp'] || game.keys['KeyW']) && !player.isJumping) {
        player.velocity.y = -player.jumpPower;
        player.isJumping = true;
    }
    
    // Gravity
    player.velocity.y += 0.8;
    
    // Update position
    player.x += player.velocity.x;
    player.y += player.velocity.y;
    
    // Ground collision
    if (player.y > canvas.height - player.height - 50) {
        player.y = canvas.height - player.height - 50;
        player.velocity.y = 0;
        player.isJumping = false;
    }
    
    // Screen boundaries
    if (player.x < 0) player.x = 0;
    if (player.x > canvas.width - player.width) player.x = canvas.width - player.width;
}

// Shooting system
function shoot() {
    game.bullets.push({
        x: game.player.x + game.player.width,
        y: game.player.y + game.player.height / 2,
        width: 10,
        height: 4,
        speed: 8,
        damage: 25,
        color: '#00ffff'
    });
}

// Special Nova Blast ability
function novaBlast() {
    for (let i = 0; i < 8; i++) {
        const angle = (Math.PI * 2 / 8) * i;
        game.bullets.push({
            x: game.player.x + game.player.width / 2,
            y: game.player.y + game.player.height / 2,
            width: 8,
            height: 8,
            speed: 6,
            damage: 40,
            color: '#ff00ff',
            velocityX: Math.cos(angle) * 6,
            velocityY: Math.sin(angle) * 6,
            isNova: true
        });
    }
}

// Enemy AI
function spawnEnemy() {
    if (Math.random() < 0.02) {
        game.enemies.push({
            x: canvas.width,
            y: Math.random() * (canvas.height - 100),
            width: 35,
            height: 35,
            health: 50,
            speed: 2 + Math.random() * 3,
            type: 'basic',
            shootTimer: 0
        });
    }
}

function updateEnemies() {
    game.enemies.forEach((enemy, index) => {
        enemy.x -= enemy.speed;
        
        // Enemy shooting
        enemy.shootTimer++;
        if (enemy.shootTimer > 60 && Math.random() < 0.03) {
            game.bullets.push({
                x: enemy.x,
                y: enemy.y + enemy.height / 2,
                width: 6,
                height: 3,
                speed: -4,
                damage: 20,
                color: '#ff4444',
                isEnemy: true
            });
            enemy.shootTimer = 0;
        }
        
        // Remove off-screen enemies
        if (enemy.x < -enemy.width) {
            game.enemies.splice(index, 1);
        }
    });
}

// Bullet physics
function updateBullets() {
    game.bullets.forEach((bullet, index) => {
        if (bullet.isNova) {
            bullet.x += bullet.velocityX;
            bullet.y += bullet.velocityY;
        } else {
            bullet.x += bullet.speed;
        }
        
        // Remove off-screen bullets
        if (bullet.x < 0 || bullet.x > canvas.width || bullet.y < 0 || bullet.y > canvas.height) {
            game.bullets.splice(index, 1);
        }
    });
}

// Collision detection
function checkCollisions() {
    // Player bullets vs enemies
    game.bullets.forEach((bullet, bIndex) => {
        if (!bullet.isEnemy) {
            game.enemies.forEach((enemy, eIndex) => {
                if (bullet.x < enemy.x + enemy.width &&
                    bullet.x + bullet.width > enemy.x &&
                    bullet.y < enemy.y + enemy.height &&
                    bullet.y + bullet.height > enemy.y) {
                    
                    enemy.health -= bullet.damage;
                    game.bullets.splice(bIndex, 1);
                    
                    if (enemy.health <= 0) {
                        game.score += 100;
                        createExplosion(enemy.x, enemy.y);
                        game.enemies.splice(eIndex, 1);
                    }
                }
            });
        }
    });
    
    // Enemy bullets vs player
    game.bullets.forEach((bullet, bIndex) => {
        if (bullet.isEnemy) {
            const player = game.player;
            if (bullet.x < player.x + player.width &&
                bullet.x + bullet.width > player.x &&
                bullet.y < player.y + player.height &&
                bullet.y + bullet.height > player.y) {
                
                player.health -= bullet.damage;
                game.bullets.splice(bIndex, 1);
                
                if (player.health <= 0) {
                    gameOver();
                }
            }
        }
    });
}

// Particle effects
function createExplosion(x, y) {
    for (let i = 0; i < 10; i++) {
        game.particles.push({
            x: x,
            y: y,
            velocityX: (Math.random() - 0.5) * 8,
            velocityY: (Math.random() - 0.5) * 8,
            life: 30,
            color: `hsl(${Math.random() * 60 + 10}, 100%, 50%)`
        });
    }
}

function updateParticles() {
    game.particles.forEach((particle, index) => {
        particle.x += particle.velocityX;
        particle.y += particle.velocityY;
        particle.life--;
        
        if (particle.life <= 0) {
            game.particles.splice(index, 1);
        }
    });
}

// Rendering
function render() {
    // Clear canvas with animated background
    ctx.fillStyle = '#0a0a2e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw stars
    for (let i = 0; i < 100; i++) {
        const x = (i * 37) % canvas.width;
        const y = (i * 23) % canvas.height;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x, y, 1, 1);
    }
    
    // Draw player
    ctx.fillStyle = '#00ff00';
    ctx.fillRect(game.player.x, game.player.y, game.player.width, game.player.height);
    
    // Draw enemies
    ctx.fillStyle = '#ff4444';
    game.enemies.forEach(enemy => {
        ctx.fillRect(enemy.x, enemy.y, enemy.width, enemy.height);
    });
    
    // Draw bullets
    game.bullets.forEach(bullet => {
        ctx.fillStyle = bullet.color;
        ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
    });
    
    // Draw particles
    game.particles.forEach(particle => {
        ctx.fillStyle = particle.color;
        ctx.globalAlpha = particle.life / 30;
        ctx.fillRect(particle.x, particle.y, 3, 3);
        ctx.globalAlpha = 1;
    });
    
    // Update UI
    document.getElementById('health').textContent = game.player.health;
    document.getElementById('score').textContent = game.score;
}

// Game loop
function gameLoop() {
    updatePlayer();
    spawnEnemy();
    updateEnemies();
    updateBullets();
    updateParticles();
    checkCollisions();
    render();
    
    requestAnimationFrame(gameLoop);
}

// Game over
function gameOver() {
    alert(`Game Over! Final Score: ${game.score}`);
    location.reload();
}

// Start the game
gameLoop();
