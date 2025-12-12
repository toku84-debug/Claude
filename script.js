class WordCloud3D {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.wordMeshes = [];
        this.container = document.getElementById('canvasContainer');
        this.isAnimating = false;
    }

    // テキストから単語の頻度を分析
    analyzeText(text) {
        // 日本語と英語の単語を分割
        const words = text
            .split(/[\s、。！？\n\r]+/)
            .filter(word => word.length > 0)
            .map(word => word.trim())
            .filter(word => word.length > 0);

        // 単語の出現回数をカウント
        const wordFrequency = {};
        words.forEach(word => {
            wordFrequency[word] = (wordFrequency[word] || 0) + 1;
        });

        // 頻度でソート
        const sortedWords = Object.entries(wordFrequency)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 50); // 最大50単語

        return sortedWords;
    }

    // Three.jsシーンを初期化
    initScene() {
        // シーンを作成
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x0a0a0a);

        // カメラを作成
        this.camera = new THREE.PerspectiveCamera(
            75,
            this.container.clientWidth / this.container.clientHeight,
            0.1,
            1000
        );
        this.camera.position.z = 50;

        // レンダラーを作成
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
        this.container.appendChild(this.renderer.domElement);

        // ライトを追加
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambientLight);

        const pointLight = new THREE.PointLight(0xffffff, 0.8);
        pointLight.position.set(50, 50, 50);
        this.scene.add(pointLight);

        // ウィンドウリサイズ対応
        window.addEventListener('resize', () => this.onWindowResize());
    }

    // ウィンドウリサイズ時の処理
    onWindowResize() {
        if (!this.camera || !this.renderer) return;

        this.camera.aspect = this.container.clientWidth / this.container.clientHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    }

    // 3Dテキストを作成（スプライトを使用）
    createTextSprite(text, size, color) {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');

        // キャンバスサイズを設定
        canvas.width = 512;
        canvas.height = 256;

        // フォントサイズを計算
        const fontSize = Math.floor(size * 3);
        context.font = `bold ${fontSize}px "Hiragino Sans", "Meiryo", sans-serif`;
        context.fillStyle = color;
        context.textAlign = 'center';
        context.textBaseline = 'middle';

        // テキストを描画
        context.fillText(text, canvas.width / 2, canvas.height / 2);

        // テクスチャを作成
        const texture = new THREE.CanvasTexture(canvas);
        texture.needsUpdate = true;

        // スプライトマテリアルを作成
        const spriteMaterial = new THREE.SpriteMaterial({
            map: texture,
            transparent: true,
            opacity: 0.9
        });

        // スプライトを作成
        const sprite = new THREE.Sprite(spriteMaterial);
        sprite.scale.set(size / 2, size / 4, 1);

        return sprite;
    }

    // ワードクラウドを生成
    generateWordCloud(wordFrequencies) {
        // 既存の単語をクリア
        this.clearWordCloud();

        if (!this.scene) {
            this.initScene();
        }

        const maxFrequency = Math.max(...wordFrequencies.map(w => w[1]));
        const colors = [
            '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A',
            '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2',
            '#F8B739', '#52B788', '#EF476F', '#06FFA5'
        ];

        wordFrequencies.forEach(([word, frequency], index) => {
            // サイズを頻度に基づいて計算
            const size = 10 + (frequency / maxFrequency) * 30;

            // ランダムな色を選択
            const color = colors[index % colors.length];

            // テキストスプライトを作成
            const sprite = this.createTextSprite(word, size, color);

            // 球面上にランダムに配置
            const radius = 35;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos((Math.random() * 2) - 1);

            sprite.position.x = radius * Math.sin(phi) * Math.cos(theta);
            sprite.position.y = radius * Math.sin(phi) * Math.sin(theta);
            sprite.position.z = radius * Math.cos(phi);

            // ランダムな回転速度を設定
            sprite.userData = {
                rotationSpeed: {
                    x: (Math.random() - 0.5) * 0.02,
                    y: (Math.random() - 0.5) * 0.02,
                    z: (Math.random() - 0.5) * 0.02
                },
                orbitSpeed: (Math.random() - 0.5) * 0.005,
                orbitRadius: radius,
                angle: theta,
                phiAngle: phi
            };

            this.scene.add(sprite);
            this.wordMeshes.push(sprite);
        });

        // アニメーション開始
        if (!this.isAnimating) {
            this.animate();
        }
    }

    // ワードクラウドをクリア
    clearWordCloud() {
        this.wordMeshes.forEach(mesh => {
            this.scene.remove(mesh);
            if (mesh.material.map) {
                mesh.material.map.dispose();
            }
            mesh.material.dispose();
        });
        this.wordMeshes = [];
    }

    // アニメーションループ
    animate() {
        this.isAnimating = true;

        const animateFrame = () => {
            requestAnimationFrame(animateFrame);

            // 各単語を回転させる
            this.wordMeshes.forEach(sprite => {
                const userData = sprite.userData;

                // 自転
                sprite.rotation.x += userData.rotationSpeed.x;
                sprite.rotation.y += userData.rotationSpeed.y;
                sprite.rotation.z += userData.rotationSpeed.z;

                // 公転
                userData.angle += userData.orbitSpeed;
                userData.phiAngle += userData.orbitSpeed * 0.5;

                sprite.position.x = userData.orbitRadius * Math.sin(userData.phiAngle) * Math.cos(userData.angle);
                sprite.position.y = userData.orbitRadius * Math.sin(userData.phiAngle) * Math.sin(userData.angle);
                sprite.position.z = userData.orbitRadius * Math.cos(userData.phiAngle);
            });

            // カメラを少し回転させる
            this.camera.position.x = Math.sin(Date.now() * 0.0001) * 5;
            this.camera.position.y = Math.cos(Date.now() * 0.0001) * 5;
            this.camera.lookAt(this.scene.position);

            this.renderer.render(this.scene, this.camera);
        };

        animateFrame();
    }

    // リセット
    reset() {
        this.clearWordCloud();
        if (this.renderer) {
            this.container.removeChild(this.renderer.domElement);
            this.renderer.dispose();
            this.renderer = null;
        }
        this.scene = null;
        this.camera = null;
        this.isAnimating = false;
    }
}

// アプリケーションの初期化
const wordCloud = new WordCloud3D();

document.getElementById('generateBtn').addEventListener('click', () => {
    const text = document.getElementById('textInput').value;

    if (!text.trim()) {
        alert('テキストを入力してください！');
        return;
    }

    const wordFrequencies = wordCloud.analyzeText(text);

    if (wordFrequencies.length === 0) {
        alert('有効な単語が見つかりませんでした！');
        return;
    }

    wordCloud.generateWordCloud(wordFrequencies);
});

document.getElementById('resetBtn').addEventListener('click', () => {
    wordCloud.reset();
    document.getElementById('textInput').value = '';
});
