const { Engine, World, Bodies, Composite, Events, Constraint } = Matter;

let engine, world;
let ground;
let blocks = [];      
let windmills = [];  
let bouncers = [];   
let particles = []; 
let balls = []; 

let clearButton, autoButton;
let modeRadio; 
let isAutoRain = false; 

let synth, piano, strings;

let bgPulse = 0; 
let bgPulseColor;

const keySettings = {
  'q': { type: 'synth', note: 'C4', radius: 18, color: '#00f6ff' },
  'w': { type: 'synth', note: 'D4', radius: 16, color: '#00d8ff' },
  'e': { type: 'synth', note: 'E4', radius: 15, color: '#00b4ff' },
  'r': { type: 'synth', note: 'F4', radius: 14, color: '#0090ff' },
  't': { type: 'synth', note: 'G4', radius: 13, color: '#006cff' },
  'y': { type: 'synth', note: 'A4', radius: 12, color: '#0048ff' },
  'u': { type: 'synth', note: 'B4', radius: 11, color: '#2400ff' },
  'i': { type: 'synth', note: 'C5', radius: 10, color: '#4800ff' },
  'o': { type: 'synth', note: 'D5', radius: 9,  color: '#6c00ff' },
  'p': { type: 'synth', note: 'E5', radius: 8,  color: '#9000ff' },

  'a': { type: 'piano', note: 'C3', radius: 26, color: '#ff3300' },
  's': { type: 'piano', note: 'D3', radius: 23, color: '#ff6600' },
  'd': { type: 'piano', note: 'E3', radius: 20, color: '#ffaa00' },
  'f': { type: 'piano', note: 'F3', radius: 18, color: '#ffff00' },
  'g': { type: 'piano', note: 'G3', radius: 16, color: '#aaff00' },
  'h': { type: 'piano', note: 'A3', radius: 14, color: '#55ff00' },
  'j': { type: 'piano', note: 'B3', radius: 12, color: '#00ff55' },
  'k': { type: 'piano', note: 'C4', radius: 10, color: '#00ffaa' },
  'l': { type: 'piano', note: 'D4', radius: 8,  color: '#00ffff' },

  'z': { type: 'strings', note: 'C5', radius: 16, color: '#b800b8' },
  'x': { type: 'strings', note: 'D5', radius: 15, color: '#da00da' },
  'c': { type: 'strings', note: 'E5', radius: 14, color: '#ff00ff' },
  'v': { type: 'strings', note: 'F5', radius: 13, color: '#ff55ff' },
  'b': { type: 'strings', note: 'G5', radius: 12, color: '#ff99ff' },
  'n': { type: 'strings', note: 'A5', radius: 11, color: '#ffccff' },
  'm': { type: 'strings', note: 'B5', radius: 10, color: '#ffffff' }
};

const keyList = Object.keys(keySettings);

function setup() {
  createCanvas(windowWidth, windowHeight);

  bgPulseColor = color(255, 0, 128); 

  engine = Engine.create();
  world = engine.world;

  ground = Bodies.rectangle(windowWidth / 2, windowHeight - 20, windowWidth, 40, { isStatic: true, label: 'ground' });
  Composite.add(world, ground);

  synth = new Tone.PolySynth(Tone.Synth).toDestination();
  synth.volume.value = -30; 
  synth.set({ oscillator: { type: "square" }, envelope: { attack: 0.005, release: 0.4 } });

  piano = new Tone.Sampler({
    urls: {
      A0: "A0.mp3", C1: "C1.mp3", "D#1": "Ds1.mp3", "F#1": "Fs1.mp3",
      A1: "A1.mp3", C2: "C2.mp3", "D#2": "Ds2.mp3", "F#2": "Fs2.mp3",
      A2: "A2.mp3", C3: "C3.mp3", "D#3": "Ds3.mp3", "F#3": "Fs3.mp3",
      A3: "A3.mp3", C4: "C4.mp3", "D#4": "Ds4.mp3", "F#4": "Fs4.mp3",
      A4: "A4.mp3", C5: "C5.mp3", "D#5": "Ds5.mp3", "F#5": "Fs5.mp3"
    },
    baseUrl: "https://tonejs.github.io/audio/salamander/",
    onload: () => console.log("🎹 鋼琴音色載入成功！")
  }).toDestination();
  piano.volume.value = -25;

  strings = new Tone.PolySynth(Tone.Synth).toDestination();
  strings.volume.value = -40; 
  strings.set({ oscillator: { type: "sawtooth" }, envelope: { attack: 0.15, decay: 0.2, sustain: 0.7, release: 0.6 } });

  createUI();

  Events.on(engine, 'collisionStart', function(event) {
    event.pairs.forEach(pair => {
      let cx = pair.collision.supports[0] ? pair.collision.supports[0].x : pair.bodyA.position.x;
      let cy = pair.collision.supports[0] ? pair.collision.supports[0].y : pair.bodyA.position.y;

      let targetBall = null;
      if (pair.bodyA.myNote) targetBall = pair.bodyA;
      else if (pair.bodyB.myNote) targetBall = pair.bodyB;

      if (targetBall) {
        Tone.start();
        
        if (targetBall.myType === 'synth') synth.triggerAttackRelease(targetBall.myNote, "8n");
        else if (targetBall.myType === 'piano') {
          if (piano.loaded) piano.triggerAttackRelease(targetBall.myNote, "4n");
          else synth.triggerAttackRelease(targetBall.myNote, "4n");
        } 
        else if (targetBall.myType === 'strings') strings.triggerAttackRelease(targetBall.myNote, "2n"); 

        bgPulse = 30; 
        bgPulseColor = color(targetBall.myColor); 

        let isHitGround = (pair.bodyA.label === 'ground' || pair.bodyB.label === 'ground');
        let isHitBouncer = (pair.bodyA.label === 'bouncer' || pair.bodyB.label === 'bouncer');

        if (isHitGround) {
          spawnParticles(cx, cy, 15, targetBall.myColor);
          Composite.remove(world, targetBall);
          let index = balls.indexOf(targetBall);
          if (index !== -1) balls.splice(index, 1);
        } else if (isHitBouncer) {
          spawnParticles(cx, cy, 8, '#00ffaa');
        } else {
          spawnMiniParticles(cx, cy, targetBall.myColor);
        }
      }
    });
  });
}

function draw() {
  background(15, 15, 25, 40); 

  Engine.update(engine);

  if (isAutoRain && frameCount % 12 === 0) {
    let randomKey = random(keyList);
    spawnBallAt(random(50, windowWidth - 50), 10, randomKey);
  }

  fill(50, 50, 70);
  noStroke();
  rectMode(CENTER);
  rect(ground.position.x, ground.position.y, windowWidth, 40);

  blocks.forEach(block => {
    push();
    fill(255, 0, 128); 
    drawingContext.shadowBlur = 10;
    drawingContext.shadowColor = 'rgba(255, 0, 128, 0.5)';
    rectMode(CENTER);
    rect(block.position.x, block.position.y, 60, 16); 
    pop();
  });

  bouncers.forEach(bouncer => {
    push();
    fill(0, 255, 170);
    drawingContext.shadowBlur = 15;
    drawingContext.shadowColor = '#00ffaa';
    ellipseMode(CENTER);
    ellipse(bouncer.position.x, bouncer.position.y, 40);
    pop();
  });

  windmills.forEach(wm => {
    push();
    translate(wm.position.x, wm.position.y);
    rotate(wm.angle);
    fill(255, 200, 0);
    drawingContext.shadowBlur = 12;
    drawingContext.shadowColor = '#ffc800';
    rectMode(CENTER);
    rect(0, 0, 100, 12); 
    ellipse(0, 0, 10);    
    pop();
  });

  balls.forEach(ball => {
    push();
    fill(ball.myColor); 
    drawingContext.shadowBlur = 12;
    drawingContext.shadowColor = ball.myColor;
    ellipseMode(CENTER);
    ellipse(ball.position.x, ball.position.y, ball.circleRadius * 2); 
    pop();
  });

  for (let i = particles.length - 1; i >= 0; i--) {
    let p = particles[i];
    p.update();
    p.display();
    if (p.alpha <= 0) particles.splice(i, 1);
  }

  push();
  fill(25, 25, 40); 
  noStroke();
  rectMode(CORNER);
  rect(0, 0, windowWidth, 80); 
  pop();
  
  fill(180);
  textSize(11);
  noStroke();
  textAlign(LEFT);
  text("滑鼠建造模式:", 25, 25);
}

function keyPressed() {
  Tone.start();
  let keyHit = key.toLowerCase();
  if (keySettings[keyHit]) {
    spawnBallAt(mouseX, 10, keyHit);
  }
}

function spawnBallAt(x, y, targetKey) {
  let settings = keySettings[targetKey];
  let newBall = Bodies.circle(x, y, settings.radius, { restitution: 0.65 });
  newBall.myType = settings.type;
  newBall.myNote = settings.note;
  newBall.circleRadius = settings.radius;
  newBall.myColor = settings.color;
  balls.push(newBall); 
  Composite.add(world, newBall);
}

function mousePressed() {
  if (mouseY > 80 && mouseY < windowHeight - 40) {
    let currentMode = modeRadio.value();

    if (currentMode === 'block') {
      let b = Bodies.rectangle(mouseX, mouseY, 60, 16, { isStatic: true });
      blocks.push(b);
      Composite.add(world, b);
    } 
    else if (currentMode === 'bouncer') {
      let pad = Bodies.circle(mouseX, mouseY, 20, { isStatic: true, restitution: 1.3, label: 'bouncer' });
      bouncers.push(pad);
      Composite.add(world, pad);
    } 
    else if (currentMode === 'windmill') {
      let axisX = mouseX;
      let axisY = mouseY;
      let blade = Bodies.rectangle(axisX, axisY, 100, 12, { label: 'windmill' });
      
      let constraint = Constraint.create({
        pointA: { x: axisX, y: axisY },
        bodyB: blade,
        pointB: { x: 0, y: 0 },
        stiffness: 1,
        length: 0
      });

      windmills.push(blade);
      Composite.add(world, [blade, constraint]);
    }
  }
}

function createUI() {
  modeRadio = createRadio();
  modeRadio.position(25, 35);
  modeRadio.option('block', '方塊');
  modeRadio.option('windmill', '風車');
  modeRadio.option('bouncer', '球');
  modeRadio.style('color', '#fff');
  modeRadio.selected('block');

  clearButton = createButton('🧹 全清空');
  clearButton.position(windowWidth - 110, 15);
  clearButton.style('padding', '6px 12px');
  clearButton.style('background-color', '#ff0080');
  clearButton.style('color', '#fff');
  clearButton.style('border', 'none');
  clearButton.style('border-radius', '4px');
  clearButton.style('cursor', 'pointer');
  clearButton.mousePressed(clearAllObjects);

  autoButton = createButton('🌧️ 自動落球: 關閉');
  autoButton.position(windowWidth - 260, 15);
  autoButton.style('padding', '6px 12px');
  autoButton.style('background-color', '#555');
  autoButton.style('color', '#fff');
  autoButton.style('border', 'none');
  autoButton.style('border-radius', '4px');
  autoButton.style('cursor', 'pointer');
  autoButton.mousePressed(toggleAutoRain);
}

function toggleAutoRain() {
  isAutoRain = !isAutoRain;
  if (isAutoRain) {
    autoButton.html('🌧️ 自動落球: 開啟');
    autoButton.style('background-color', '#0090ff');
  } else {
    autoButton.html('🌧️ 自動落球: 關閉');
    autoButton.style('background-color', '#555');
  }
}

function clearAllObjects() {
  blocks.forEach(b => Composite.remove(world, b));
  bouncers.forEach(b => Composite.remove(world, b));
  windmills.forEach(w => Composite.remove(world, w));
  balls.forEach(ball => Composite.remove(world, ball));
  
  blocks = [];
  bouncers = [];
  windmills = [];
  balls = [];
}

function spawnParticles(x, y, count, ballColor) {
  for (let i = 0; i < count; i++) particles.push(new Particle(x, y, 4, ballColor));
}

function spawnMiniParticles(x, y, ballColor) {
  for (let i = 0; i < 3; i++) particles.push(new Particle(x, y, 1.5, ballColor));
}

class Particle {
  constructor(x, y, speedScale, ballColor) {
    this.x = x; this.y = y;
    this.vx = random(-speedScale, speedScale);
    this.vy = random(-speedScale * 1.5, -0.5);
    this.alpha = 255; this.color = ballColor;
  }
  update() { this.x += this.vx; this.y += this.vy; this.vy += 0.08; this.alpha -= 6; }
  display() {
    push(); noStroke();
    let c = color(this.color); c.setAlpha(this.alpha); fill(c);
    drawingContext.shadowBlur = 8; drawingContext.shadowColor = this.color;
    ellipse(this.x, this.y, 4); pop();
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  Matter.Body.setPosition(ground, { x: windowWidth / 2, y: windowHeight - 20 });
}