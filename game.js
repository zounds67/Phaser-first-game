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

// Bomb gun: the group of shots, and the way the dude faces (1 is right, -1 is left).
var shots;
var facing = 1;

// Rewards: the sky, kept in a box so it can change colour.
var sky;
// The B key, the sky’s colours, and which one it is now (0 is the first).
var keyB;
var skyColors = [0xffffff, 0xffb070, 0x6677cc];
var skyIndex = 0;


// Charge shot: how much charge there is, its label, and the group of charged shots.
var charge = 0;
var chargeText;
var bigShots;



// Costume studio: the costumes, in the wardrobe at the top right, and their pictures there.
var costumes = ['dude', 'bunny', 'penguin', 'little-dragon'];
var wardrobe = [];
// Which costume in the list he has on (0 is the first), and the C key.
var costumeIndex = 0;
var keyC;
// The costumes he can wear, and a label for messages.
var unlocked = ['dude', 'bunny', 'penguin'];
var costumeText;

// Ground studio: the grounds in order, which one is on (0 is the first), and the G key.
var grounds = ['woodland-moss', 'bamboo-grove', 'burrow-earth', 'frozen-lake', 'river-stone', 'coral-lagoon', 'candy-cloud', 'sunny-brick', 'crystal-tech', 'training-arena'];
var groundIndex = 0;
var keyG;

var game = new Phaser.Game(config);

// Phaser calls preload first, to load the pictures.
function preload ()
{
    this.load.image('sky', 'assets/sky.png');

    this.load.image('ground', 'assets/platform.png');
    this.load.image('star', 'assets/star.png');
    this.load.image('bomb', 'assets/bomb.png');
    this.load.spritesheet('dude', 'assets/dude.png', { frameWidth: 32, frameHeight: 48 });

    // Your ideas
    // Rewards: the robot’s picture, nine frames like the dude’s.
    this.load.spritesheet('robot', 'assets/robot.png', { frameWidth: 32, frameHeight: 48 });
    // Costume studio: each costume’s pictures, nine frames like the dude’s.
    this.load.spritesheet('bunny', 'assets/skins/bunny.png', { frameWidth: 32, frameHeight: 48 });
    this.load.spritesheet('penguin', 'assets/skins/penguin.png', { frameWidth: 32, frameHeight: 48 });
    this.load.spritesheet('little-dragon', 'assets/skins/little-dragon.png', { frameWidth: 32, frameHeight: 48 });
    // Ground studio: ten grounds, each 400 × 32 like platform.png.
    this.load.image('woodland-moss', 'assets/platform-themes/woodland-moss.png');
    this.load.image('bamboo-grove', 'assets/platform-themes/bamboo-grove.png');
    this.load.image('burrow-earth', 'assets/platform-themes/burrow-earth.png');
    this.load.image('frozen-lake', 'assets/platform-themes/frozen-lake.png');
    this.load.image('river-stone', 'assets/platform-themes/river-stone.png');
    this.load.image('coral-lagoon', 'assets/platform-themes/coral-lagoon.png');
    this.load.image('candy-cloud', 'assets/platform-themes/candy-cloud.png');
    this.load.image('sunny-brick', 'assets/platform-themes/sunny-brick.png');
    this.load.image('crystal-tech', 'assets/platform-themes/crystal-tech.png');
    this.load.image('training-arena', 'assets/platform-themes/training-arena.png');
    // Bomb gun 1: A picture for the shots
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

    // Your ideas
    sky = this.children.list.find(thing => thing.texture && thing.texture.key === 'sky');
    keyB = this.input.keyboard.addKey('B');
    bigShots = this.physics.add.group({ allowGravity: false });
    this.physics.add.overlap(bigShots, bombs, blastBomb, null, this);
    // Bomb gun 2: A group for the shots
    // Make the group of shots, without gravity, and keep it in shots.
    shots = this.physics.add.group({allowGravity: false});

    // Bomb gun 5: When a shot touches a bomb
    // When a shot touches a bomb, call pushBomb: shots first, then bombs.
    this.physics.add.overlap(shots, bombs, pushBomb, null, this)


    // Rewards 1: A new colour
    // Give the dude a new colour.
    player.setTint(0x00FF00)


    // Charge shot 2: A charge meter
    // A label for the charge, under the score.
    chargeText = this.add.text(16, 56, 'Charge: 0',  {fontSize: '24px', fill: '#000'})


    // Ground studio 1: Choose a ground
    // Choose the ground: usePlatforms with a ground’s name.
    usePlatforms('frozen-lake')


    // Phone controls 1: Buttons for a phone
    // Buttons for a phone: touchButtons with your buttons, the biggest first.
    touchButtons({ Jump: 'up', Fire: 'space', Charge: 'shift'  })


    // Phone controls 2: Small buttons for the rest
    // Small buttons on the left: smallButtons with your other keys.
    smallButtons({Sky: 'B', Costume: 'C', Ground: 'G' })
    makeWardrobe(this);
    keyC = this.input.keyboard.addKey('C');
    costumeText = this.add.text(784, 72, '', { fontSize: '16px', fill: '#000' }).setOrigin(1, 0);
    keyG = this.input.keyboard.addKey('G');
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

    // Your ideas
    // Bomb gun 3: Which way is he facing?
    // Remember which way he faces: -1 for left, 1 for right.
    if (player.body.velocity.x == 160)
        {
            facing = 1
        }
    if (player.body.velocity.x == -160)
        {
            facing = -1
        }    

    // Bomb gun 4: Fire!
    // Space fires a shot the way he faces.
    if (Phaser.Input.Keyboard.JustDown(cursors.space) == true)
    {
        shot = shots.create(player.x,player.y, 'shot');
        shot.setVelocityX(facing*500);
    }


        


    // Rewards 5: Choose the sky with B
    // With 50 points, B chooses the sky.
    if (Phaser.Input.Keyboard.JustDown(keyB) && score >= 50)
    {
        var colorSky;
        skyIndex = (skyIndex + 1) % skyColors.length;
        colorSky = skyColors[skyIndex];
        sky.setTint(colorSky);
    }   

    // Charge shot 5: A big shot costs 5
    // With 5 charge, Shift fires a big shot.
    if (Phaser.Input.Keyboard.JustDown(cursors.shift) && charge >= 5)
    {
    var big;
    big = bigShots.create(player.x, player.y, 'shot');
    big.setVelocityX(500 * facing); 
    big.setScale(2);
    charge -= 5;
    chargeText.setText('Charge: ' + charge)
    }


    // Costume studio 2: C for the next costume
    // C puts on the next costume in the list.
    if (Phaser.Input.Keyboard.JustDown(keyC))
    {
        var costume;
        costumeIndex = (costumeIndex + 1) % costumes.length;
        costume = costumes[costumeIndex];
        chooseSkin(costume)
    }   

    // Ground studio 2: G for the next ground
    // G puts on the next ground in the list.
    if (Phaser.Input.Keyboard.JustDown(keyG))
    {
        var ground
        groundIndex = (groundIndex + 1) % grounds.length;
        ground = grounds[groundIndex];
        usePlatforms(ground)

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

    // Your ideas
    // Rewards 2: A sunset at 50 points
    // At 50 points, a sunset sky.
    if (score >= 50 == true)
    {
    sky.setTint(0xFF5500)
    }

    // Rewards 3: Night at 100 points
    // At 100 sky.setTint(color)
    if (score >= 100 == true)
    {
    sky.setTint(0x6677cc)
    }

    // Rewards 4: A robot skin at 150 points
    if (score >= 150 == true)
    {// At 150 points, the robot skin.
    useRobot()
    }


    // Charge shot 1: Stars charge it up
    // Each star adds 1 to charge.
    charge += 1


    // Charge shot 3: The meter keeps up
    // Show the new charge.
    chargeText.setText('Charge:' + charge)


    // Costume studio 4: Earn the dragon
    // At 100 points, the dragon unlocks.
    if (score >= 100)
    {
    unlockSkin('little-dragon');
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
    // Bomb gun 6: Push the bomb away
    // Push the bomb the way the shot was going, then switch the shot off.
    bomb.setVelocityX(shot.body.velocity.x)
    shot.disableBody(true, true)

}

// useRobot swaps the dude for the robot: its picture, and the walk animations made again from its frames.
function useRobot ()
{
    // Only the dude becomes the robot: not the robot again, and not a costume he chose in the Costume studio.
    if (player.texture.key !== 'dude')
    {
        return;
    }
    var anims = player.scene.anims;
    anims.remove('left');
    anims.remove('turn');
    anims.remove('right');
    anims.create({ key: 'left', frames: anims.generateFrameNumbers('robot', { start: 0, end: 3 }), frameRate: 10, repeat: -1 });
    anims.create({ key: 'turn', frames: [ { key: 'robot', frame: 4 } ], frameRate: 20 });
    anims.create({ key: 'right', frames: anims.generateFrameNumbers('robot', { start: 5, end: 8 }), frameRate: 10, repeat: -1 });
    player.setTexture('robot', 4);
}

// Phaser calls blastBomb when a charged shot touches a bomb.
function blastBomb (shot, bomb)
{
    // Charge shot 6: Destroy it, or freeze it?
    // Destroy the bomb, or freeze it. Then switch the shot off.
    bomb.setVelocity(0, 0);
    bomb.body.moves = false;
    bomb.setTint(0x99ddff);
    shot.disableBody(true, true)
}



// The wardrobe: a picture of each costume at the top right. Clicking one calls chooseSkin with its name.
function makeWardrobe (scene)
{
    var x = 800 - 40 * costumes.length;
    for (var id of costumes)
    {
        var picture = scene.add.image(x, 40, id, 4).setInteractive();
        picture.costume = id;
        // In here, this is the picture that was clicked.
        picture.on('pointerdown', function ()
        {
            chooseSkin(this.costume);
            // C goes on from the costume he has on now (a locked one stays off).
            costumeIndex = costumes.indexOf(player.texture.key);
        });
        wardrobe.push(picture);
        x += 40;
    }
    showLocks();
}

// useSkin puts the dude in a costume: its picture, and the walk animations made again from its frames, like useRobot.
function useSkin (id)
{
    var anims = player.scene.anims;
    anims.remove('left');
    anims.remove('turn');
    anims.remove('right');
    anims.create({ key: 'left', frames: anims.generateFrameNumbers(id, { start: 0, end: 3 }), frameRate: 10, repeat: -1 });
    anims.create({ key: 'turn', frames: [ { key: id, frame: 4 } ], frameRate: 20 });
    anims.create({ key: 'right', frames: anims.generateFrameNumbers(id, { start: 5, end: 8 }), frameRate: 10, repeat: -1 });
    player.setTexture(id, 4);
    // A costume has its own colours, so the tint from Rewards comes off.
    player.clearTint();
}

// The wardrobe calls chooseSkin with the name of the costume that was clicked.
function chooseSkin (id)
{
    // Costume studio 3: Locked costumes
    // A locked costume: say so, and stop here
    if (!isSkinUnlocked(id))
    {
    costumeText.setText(id + ' locked')
    return
    }
    // Costume studio 1: Try on a costume
    // Put the dude in the costume called id.
    print('Now wearing: ' + name);
    useSkin (id)
}

// isSkinUnlocked gives back true when the costume called id is in the list unlocked, and false when it isn’t.
function isSkinUnlocked (id)
{
    return unlocked.includes(id);
}

// showLocks makes the pictures of the locked costumes dark.
function showLocks ()
{
    for (var picture of wardrobe)
    {
        if (isSkinUnlocked(picture.costume))
        {
            picture.clearTint();
        }
        else
        {
            picture.setTint(0x333333);
        }
    }
}

// unlockSkin adds a costume to the list unlocked, says so, and lights up its picture. It doesn’t put it on.
function unlockSkin (id)
{
    if (!unlocked.includes(id))
    {
        unlocked.push(id);
        costumeText.setText('You can wear a new costume!');
    }
    showLocks();
}

// usePlatforms puts every platform in the ground called id: the ground, the ledges, and any you made. Only the
// picture changes: where they are, how big they are and what’s solid stay the same.
function usePlatforms (id)
{
    for (var ledge of platforms.getChildren())
    {
        ledge.setTexture(id);
    }
    // Which ground is on now (if it’s in the list), so G goes on from it.
    if (grounds.includes(id))
    {
        groundIndex = grounds.indexOf(id);
    }
}


