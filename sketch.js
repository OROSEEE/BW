//appel des fonctions
let capture;
let previousFrame;
let threshold = 50;
let squares = [];
let resetButton;
let startRecBtn, stopRecBtn, downloadBtn, movementToggleBtn; // boutons principaux

let recorder, recordedChunks = [];
let isRecording = false;
let recordStartTime = 0;
let recordTimer = 0;
let audioDest;

let timerDisplay; // affichage HTML séparé du timer
let showMovement = false; // état d'affichage du mouvement
let headerHeight = 50; // hauteur du header

function setup() {
  createCanvas(windowWidth, windowHeight);
  capture = createCapture(VIDEO); // création capture vidéo
  capture.size(windowWidth, windowHeight - headerHeight); // ✅ taille adaptative
  capture.hide(); // cacher le flux video

  //config texte
  textSize(16);
  fill(0);

  // --- Création du header ---
  const header = createDiv();
  header.style('display', 'flex');
  header.style('width', '100vw');
  header.style('position', 'fixed');
  header.style('top', '0');
  header.style('left', '0');
  header.style('z-index', '10');
  header.style('font-family', 'monospace');
  header.style('background', '#f0f0f0');
  header.style('border-bottom', '2px solid black');
  header.style('text-align', 'center');
  header.style('height', `${headerHeight}px`);

  function styleButton(btn) {
    btn.style('flex', '1');
    btn.style('height', '100%');
    btn.style('border', 'none');
    btn.style('background', 'none');
    btn.style('font-family', 'monospace');
    btn.style('font-size', '16px');
    btn.style('cursor', 'pointer');
    btn.style('transition', 'background 0.2s');
    btn.mouseOver(() => btn.style('background', '#ddd'));
    btn.mouseOut(() => btn.style('background', 'none'));
  }

  // Bouton Reset
  resetButton = createButton('Reset'); //crea du boutton
  resetButton.parent(header); //lié au html
  resetButton.mousePressed(() => {
    squares = []; // réinitialisation des carrés à 0 qd préssé
  });
  styleButton(resetButton);

  // Bouton d'enregistrement
  startRecBtn = createButton('Start Recording');
  startRecBtn.parent(header);
  startRecBtn.mousePressed(startRecordingWithAudio); //lance la variable 
  styleButton(startRecBtn);

  stopRecBtn = createButton('Stop Recording');
  stopRecBtn.parent(header);
  stopRecBtn.mousePressed(stopRecording);
  styleButton(stopRecBtn);

  // Bouton pour télécharger le fichier
  downloadBtn = createButton('Télécharger');
  downloadBtn.parent(header);
  downloadBtn.mousePressed(saveRecording);
  styleButton(downloadBtn);

  // Bouton pour activer/désactiver l'affichage du mouvement
  movementToggleBtn = createButton('Afficher Caméra');
  movementToggleBtn.parent(header);
  movementToggleBtn.mousePressed(toggleMovementDisplay);
  styleButton(movementToggleBtn);

  // Crée un affichage HTML pour le timer
  timerDisplay = createDiv('');
  timerDisplay.style('position', 'fixed');
  timerDisplay.style('bottom', '10px');
  timerDisplay.style('right', '20px');
  timerDisplay.style('color', 'red');
  timerDisplay.style('font-family', 'monospace');
  timerDisplay.style('font-size', '20px');
  timerDisplay.hide(); // caché au début
}

function draw() {
  background(255); // bg blanc 
  capture.loadPixels(); // permet de charger les données

  if (previousFrame) {
    let movementImage = createImage(capture.width, capture.height); // création image
    movementImage.loadPixels(); // chargement pixels

    let whiteCount = 0; // compte le nombre de pxl qui ne bougent pas 
    let blackCount = 0; // compte nombre pxl en mouvement

    // Parcours de tous les pixels de l'image
    for (let x = 0; x < capture.width; x++) { 
      for (let y = 0; y < capture.height; y++) { 
        let index = (x + y * capture.width) * 4; // index du pixel dans le tableau

        let r1 = capture.pixels[index]; // récupération des couleurs à l'instant T
        let g1 = capture.pixels[index + 1];
        let b1 = capture.pixels[index + 2];

        let r0 = previousFrame.pixels[index]; // récupération des couleurs de l'image précédente
        let g0 = previousFrame.pixels[index + 1];
        let b0 = previousFrame.pixels[index + 2];

        let diff = dist(r0, g0, b0, r1, g1, b1); // calcul de la différence 

        let val;
        if (diff < threshold) { // si la diff est plus petite que le seuil 
          val = 255; // pixel blanc
          whiteCount++; // ajout au compteur de pixels immobiles
        } else {
          val = map(diff, threshold, 255, 200, 0); // sinon il devient plus sombre
          blackCount++; // ajout au compteur de pixels en mouvement
        }

        // Écriture du résultat en niveau de gris
        movementImage.pixels[index] = val; 
        movementImage.pixels[index + 1] = val;
        movementImage.pixels[index + 2] = val;
        movementImage.pixels[index + 3] = 255;
      }
    }

    movementImage.updatePixels(); // applique les changements

    // Affiche l'image du mouvement si activée
    if (showMovement) {
      image(movementImage, 0, 0, width, height); // adapte à la taille du canvas
    }

    // Calcul du pourcentage de pixels en mouvement
    let totalPixels = capture.width * capture.height; 
    let blackPercent = ((blackCount / totalPixels) * 100).toFixed(2); 

    //fill(0);
    //text(`Pixels en mouvement : ${blackPercent}%`, 10, height - 20); // affichage du texte

    // Si > 5%, ajouter un carré + son
    if (blackPercent > 5) {
      let squareSize = 50;
      let x = random(0, width - squareSize);
      let y = random(0, height - squareSize);
      squares.push({ x, y, size: squareSize });

      // Générer un son
      playBeep();
    }

    

    // Dessiner les carrés et relier entre eux
    noFill();
    stroke(0, 50); // lignes semi-transparentes
    strokeWeight(2);

    // Relier tous les carrés entre eux
    for (let i = 0; i < squares.length; i++) { // parcourt le tableau de carré
      for (let j = i + 1; j < squares.length; j++) {
        let sq1 = squares[i]; 
        let sq2 = squares[j];
        let x1 = sq1.x + sq1.size / 2; //relier les carrées en leurs centres
        let y1 = sq1.y + sq1.size / 2;
        let x2 = sq2.x + sq2.size / 2;
        let y2 = sq2.y + sq2.size / 2;
        line(x1, y1, x2, y2);
      }
    }

    // Dessiner les carrés au-dessus des lignes
    noStroke();
    fill(0);
    for (let sq of squares) {
      rect(sq.x, sq.y, sq.size, sq.size);
    }
  }

  // Timer affiché hors du canvas (non inclus dans la vidéo)
  if (isRecording) {
    recordTimer = (millis() - recordStartTime) / 1000; // secondes écoulées
    timerDisplay.html(`${recordTimer.toFixed(1)} s`);
    timerDisplay.show();
  } else {
    timerDisplay.hide();
  }

  // Mettre à jour l'image précédente
  previousFrame = createImage(capture.width, capture.height);
  previousFrame.copy(capture, 0, 0, capture.width, capture.height, 0, 0, capture.width, capture.height);
  previousFrame.loadPixels();
}

// ✅ Redimensionne automatiquement le canvas et la caméra
function windowResized() {
  resizeCanvas(windowWidth, windowHeight - headerHeight);
  capture.size(windowWidth, windowHeight - headerHeight);
}

// “bip” aléatoire
function playBeep() {
  let osc = new p5.Oscillator();
  osc.setType('sine'); // type d'onde
  osc.freq(random(200, 800)); // fréquence aléatoire
  osc.amp(0.2); // volume
  osc.start();
  osc.amp(0, 0.2);
  osc.stop(0.3);
}

// --- Enregistrement vidéo + audio ---
function startRecordingWithAudio() {
  if (isRecording) return;
  isRecording = true;
  recordStartTime = millis();

  const canvasStream = document.querySelector('canvas').captureStream(30);
  const audioCtx = getAudioContext();

  audioDest = audioCtx.createMediaStreamDestination();
  if (typeof p5 !== 'undefined' && p5.soundOut) {
    p5.soundOut.output.connect(audioDest);
  }

  const combinedStream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...audioDest.stream.getAudioTracks()
  ]);

  recorder = new MediaRecorder(combinedStream, {
    mimeType: 'video/webm;codecs=vp9,opus'
  });

  recordedChunks = [];
  recorder.ondataavailable = e => {
    if (e.data.size > 0) recordedChunks.push(e.data);
  };
  recorder.onstop = () => {
    console.log("Enregistrement terminé ! Prêt à télécharger avec le bouton Télécharger.");
  };
  recorder.start();

  console.log("Enregistrement vidéo + audio démarré !");
}

function stopRecording() {
  if (!isRecording || !recorder) return;
  isRecording = false;
  recorder.stop();
  recordTimer = 0;
  console.log("Enregistrement arrêté !");
}

async function saveRecording() {
  if (recordedChunks.length === 0) {
    console.log("Aucune vidéo à télécharger !");
    return;
  }

  console.log("Téléchargement du fichier...");
  const blob = new Blob(recordedChunks, { type: 'video/webm' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `mouvement_${nf(hour(), 2)}-${nf(minute(), 2)}-${nf(second(), 2)}.webm`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  console.log("Fichier téléchargé !");
}

// --- Activer / Désactiver l’affichage du mouvement ---
function toggleMovementDisplay() {
  showMovement = !showMovement;
  if (showMovement) {
    movementToggleBtn.html('Masquer Caméra');
  } else {
    movementToggleBtn.html('Afficher Caméra');
  }
}
