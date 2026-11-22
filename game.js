// The game's settings. Phaser reads them when it builds the game.
var config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 300 },
            debug: false
        }
    },
    scene: {
        preload: preload,
        create: create,
        update: update
    }
};

var player;
var stars;
var bombs;
var platforms;
var cursors;
var score = 0;
var gameOver = false;
var scoreText;

// A gun that pushes bombs: the group of shots, and the way the dude faces (1 is right, -1 is left).
var shots;
var facing = 1;

var game = new Phaser.Game(config);

// Phaser calls preload first, to load the pictures.
function preload ()
{
    this.load.image('sky', 'assets/sky.png');

    this.load.image('ground', 'assets/platform.png');
    this.load.image('star', 'assets/star.png');
    this.load.image('bomb', 'assets/bomb.png');
    this.load.spritesheet('dude', 'assets/dude.png', { frameWidth: 32, frameHeight: 48 });

    // A gun that pushes bombs
    // Mission 1: A picture for the shots
    // Load the picture assets/shot.png with the nickname 'shot'.
    this.load.image('shot', 'assets/shot.png')

}

// Then it calls create once, to build the world.
function create ()
{
    this.add.image(400, 300, 'sky');

    platforms = this.physics.add.staticGroup();

    platforms.create(400, 568, 'ground').setScale(2).refreshBody();

    platforms.create(600, 400, 'ground');
    platforms.create(50, 250, 'ground');
    platforms.create(750, 220, 'ground');

    player = this.physics.add.sprite(100, 450, 'dude');

    player.setBounce(0.2);
    player.setCollideWorldBounds(true);

    this.physics.add.collider(player, platforms);

    this.anims.create({
        key: 'left',
        frames: this.anims.generateFrameNumbers('dude', { start: 0, end: 3 }),
        frameRate: 10,
        repeat: -1
    });

    this.anims.create({
        key: 'turn',
        frames: [ { key: 'dude', frame: 4 } ],
        frameRate: 20
    });

    this.anims.create({
        key: 'right',
        frames: this.anims.generateFrameNumbers('dude', { start: 5, end: 8 }),
        frameRate: 10,
        repeat: -1
    });

    cursors = this.input.keyboard.createCursorKeys();

    stars = this.physics.add.group({
        key: 'star',
        repeat: 11,
        setXY: { x: 12, y: 0, stepX: 70 }
    });

    stars.children.iterate(function (child) {

        child.setBounceY(Phaser.Math.FloatBetween(0.4, 0.8));

    });

    this.physics.add.collider(stars, platforms);

    this.physics.add.overlap(player, stars, collectStar, null, this);

    scoreText = this.add.text(16, 16, 'score: 0', { fontSize: '32px', fill: '#000' });

    bombs = this.physics.add.group();

    this.physics.add.collider(bombs, platforms);

    this.physics.add.collider(player, bombs, hitBomb, null, this);

    // A gun that pushes bombs
    // Mission 2: A group for the shots
    // Make the group of shots, without gravity, and keep it in shots.
    shots = this.physics.add.group({allowGravity: false});

    // Mission 5: When a shot touches a bomb
    // When a shot touches a bomb, call pushBomb: shots first, then bombs.
    this.physics.add.overlap(shots, bombs, pushBomb, null, this)

}

// Then it calls update again and again, about 60 times a second.
function update ()
{
    if (gameOver)
    {
        return;
    }

    if (cursors.left.isDown)
    {
        player.setVelocityX(-160);

        player.anims.play('left', true);
    }
    else if (cursors.right.isDown)
    {
        player.setVelocityX(160);

        player.anims.play('right', true);
    }
    else
    {
        player.setVelocityX(0);

        player.anims.play('turn');
    }

    if (cursors.up.isDown && player.body.touching.down)
    {
        player.setVelocityY(-330);
    }

    // A gun that pushes bombs
    // Mission 3: Which way is he facing?
    // Remember which way he faces: -1 for left, 1 for right.
    if (player.body.velocity.x == 160)
        {
            facing = 1
        }
    if (player.body.velocity.x == -160)
        {
            facing = -1
        }    

    // Mission 4: Fire!
    // Space fires a shot the way he faces.
    if (Phaser.Input.Keyboard.JustDown(cursors.space) == true)
    {
        shot = shots.create(player.x,player.y, 'shot');
        shot.setVelocityX(facing*500);
    }


        

}

// Phaser calls collectStar when the dude touches a star.
function collectStar (player, star)
{
    star.disableBody(true, true);

    score += 10;
    scoreText.setText('Score: ' + score);

    if (stars.countActive(true) === 0)
    {
        //  1. Bring every star back: a for … of loop through stars.getChildren().
        for (var child of stars.getChildren())
        {
            child.enableBody(true, child.x, 0, true, true);
        }

        //  2. A bomb on the side away from the player
        var x;
        if (player.x < 400)
        {
            x = Phaser.Math.Between(400, 800);
        }
        else
        {
            x = Phaser.Math.Between(0, 400);
        }
        // Make the bomb at (x, 16) here.
        var bomb = bombs.create(x, 16, 'bomb');
        bomb.setBounce(1);
        bomb.setCollideWorldBounds(true);
        bomb.setVelocity(Phaser.Math.Between(-200, 200), 20);
    }
}

// Phaser calls hitBomb when a bomb hits the dude.
function hitBomb (player, bomb)
{
    this.physics.pause();

    player.setTint(0xff0000);

    player.anims.play('turn');

    gameOver = true;
}

// Phaser calls pushBomb when a shot touches a bomb.
function pushBomb (shot, bomb)
{
    // Mission 6: Push the bomb away
    // Push the bomb the way the shot was going, then switch the shot off.
    bomb.setVelocityX(shot.body.velocity.x)
    shot.disableBody(true, true)

}

