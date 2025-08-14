function Game() {
  this.width = 40;
  this.height = 24;
  this.map = [];
  this.tileSize = 50;

  this.hero = null;
  this.enemies = [];

  this.init = function() {
    this.calculateTileSize();
    this.generateMap();
    this.render();
    this.setupControls();

    var self = this;
    $(window).resize(function(){
      self.calculateTileSize();
      self.render();
    });
  };

  this.calculateTileSize = function() {
    var $field = $(".field");
    var maxWidth = $field.width();
    var maxHeight = $field.height();

    var tileWidth = Math.floor(maxWidth / this.width);
    var tileHeight = Math.floor(maxHeight / this.height);

    this.tileSize = Math.min(tileWidth, tileHeight);

    $field.css({
      width: this.tileSize * this.width + "px",
      height: this.tileSize * this.height + "px"
    });
  };

  this.randInt = function(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  };

  this.shuffle = function(array) {
    for (var i = array.length - 1; i > 0; i--) {
      var j = this.randInt(0, i);
      var temp = array[i];
      array[i] = array[j];
      array[j] = temp;
    }
    return array;
  };

  this.generateMap = function() {
    this.map = [];
    for (var y = 0; y < this.height; y++) {
      var row = [];
      for (var x = 0; x < this.width; x++) {
        row.push({type: "wall"});
      }
      this.map.push(row);
    }

    // создаём комнаты
    var roomsCount = this.randInt(5, 10);
    for (var i = 0; i < roomsCount; i++) {
      var w = this.randInt(3, 8);
      var h = this.randInt(3, 8);
      var x0 = this.randInt(1, this.width - w - 1);
      var y0 = this.randInt(1, this.height - h - 1);
      for (var y = y0; y < y0 + h; y++) {
        for (var x = x0; x < x0 + w; x++) {
          this.map[y][x].type = "floor";
        }
      }
    }

    // вертикальные коридоры
    for (var i = 0; i < this.randInt(3,5); i++) {
      var x = this.randInt(1,this.width-2);
      for (var y=0; y<this.height; y++) this.map[y][x].type = "floor";
    }

    // горизонтальные коридоры
    for (var i = 0; i < this.randInt(3,5); i++) {
      var y = this.randInt(1,this.height-2);
      for (var x=0; x<this.width; x++) this.map[y][x].type = "floor";
    }

    this.removeIsolatedAreas();

    // получаем все floor тайлы
    var floorTiles = [];
    for (var y=0; y<this.height; y++){
      for (var x=0; x<this.width; x++){
        if(this.map[y][x].type==="floor") floorTiles.push({x:x,y:y});
      }
    }
    floorTiles = this.shuffle(floorTiles);

    // мечи
    for (var i=0; i<2 && i<floorTiles.length; i++){
      var pos = floorTiles[i];
      this.map[pos.y][pos.x].type = "sword";
    }
    // зелья
    for (var i=2; i<12 && i<floorTiles.length; i++){
      var pos = floorTiles[i];
      this.map[pos.y][pos.x].type = "potion";
    }

    // доступные тайлы для героя и врагов
    var availableTiles = [];
    for (var y=0; y<this.height; y++){
      for (var x=0; x<this.width; x++){
        var t = this.map[y][x].type;
        if(t==="floor" || t==="sword" || t==="potion") availableTiles.push({x:x,y:y});
      }
    }
    availableTiles = this.shuffle(availableTiles);

    // герой
    if(availableTiles.length>0){
      var heroPos = availableTiles.shift();
      this.hero = {x: heroPos.x, y: heroPos.y, hp: 100, attackPower: 20, inventory: {swords:0, potions:0}};
    }

    // враги
    this.enemies = [];
    var enemiesCount = Math.min(10, availableTiles.length);
    for(var i=0; i<enemiesCount; i++){
      var pos = availableTiles.shift();
      this.enemies.push({x:pos.x, y:pos.y, hp:100});
    }
  };

  this.removeIsolatedAreas = function(){
    var visited=[];
    for(var y=0;y<this.height;y++){
      visited[y]=[];
      for(var x=0;x<this.width;x++) visited[y][x]=false;
    }

    var queue=[];
    outer:
    for(var y=0;y<this.height;y++){
      for(var x=0;x<this.width;x++){
        if(this.map[y][x].type==="floor"){
          queue.push({x:x,y:y});
          visited[y][x]=true;
          break outer;
        }
      }
    }
    if(queue.length===0) return;

    while(queue.length>0){
      var cur=queue.shift();
      var neighbors=[{x:cur.x+1,y:cur.y},{x:cur.x-1,y:cur.y},{x:cur.x,y:cur.y+1},{x:cur.x,y:cur.y-1}];
      for(var i=0;i<neighbors.length;i++){
        var n=neighbors[i];
        if(n.x>=0 && n.x<this.width && n.y>=0 && n.y<this.height){
          if(!visited[n.y][n.x] && this.map[n.y][n.x].type==="floor"){
            visited[n.y][n.x]=true;
            queue.push(n);
          }
        }
      }
    }

    for(var y=0;y<this.height;y++){
      for(var x=0;x<this.width;x++){
        if(this.map[y][x].type==="floor" && !visited[y][x]) this.map[y][x].type="wall";
      }
    }
  };

  this.render=function(){
    var $field=$(".field");
    $field.empty();

    for(var y=0;y<this.height;y++){
      for(var x=0;x<this.width;x++){
        var tile=this.map[y][x];
        var $tile=$("<div></div>").addClass("tile");

        if(tile.type==="wall") $tile.addClass("tileW");
        else if(tile.type==="sword") $tile.addClass("tileSW");
        else if(tile.type==="potion") $tile.addClass("tileHP");

        $tile.css({left:x*this.tileSize+"px", top:y*this.tileSize+"px",
          width:this.tileSize+"px", height:this.tileSize+"px",
          "background-size":"100% 100%", position:"absolute"});

        $field.append($tile);
      }
    }

    // рендерим врагов поверх тайлов
    for(var i=0;i<this.enemies.length;i++){
      var e=this.enemies[i];
      var $tile=$("<div></div>").addClass("tile tileE").css({
        left:e.x*this.tileSize+"px",
        top:e.y*this.tileSize+"px",
        width:this.tileSize+"px",
        height:this.tileSize+"px",
        "background-size":"100% 100%",
        position:"absolute"
      });
      var $hp=$("<div></div>").addClass("health").css({width:Math.max(0,e.hp)+"%"});
      $tile.append($hp);
      $field.append($tile);
    }

    // рендерим героя поверх тайлов
    if(this.hero){
      var $tile=$("<div></div>").addClass("tile tileP").css({
        left:this.hero.x*this.tileSize+"px",
        top:this.hero.y*this.tileSize+"px",
        width:this.tileSize+"px",
        height:this.tileSize+"px",
        position:"absolute"
      });
      var $hp=$("<div></div>").addClass("health").css({width:Math.max(0,this.hero.hp)+"%"});
      $tile.append($hp);
      $field.append($tile);
    }
  };

  this.setupControls=function(){
    var self=this;
    $(document).keydown(function(e){
      var code=e.code;
      var dx=0,dy=0;
      if(code==='KeyW') dy=-1;
      else if(code==='KeyS') dy=1;
      else if(code==='KeyA') dx=-1;
      else if(code==='KeyD') dx=1;
      else if(code==='Space'){ e.preventDefault(); self.attackAdjacentEnemies(); return;}
      else return;

      e.preventDefault();
      self.moveHero(dx,dy);
    });
  };

  this.moveHero=function(dx,dy){
    var newX=this.hero.x+dx;
    var newY=this.hero.y+dy;

    if(newX<0 || newX>=this.width || newY<0 || newY>=this.height) return;

    var targetTile=this.map[newY][newX].type;

    if(targetTile==='wall') return;

    if(targetTile==='sword'){
      this.hero.inventory.swords++;
      this.hero.attackPower+=10;
      this.map[newY][newX].type='floor';
    } else if(targetTile==='potion'){
      if(this.hero.hp<100){
        this.hero.inventory.potions++;
        this.map[newY][newX].type='floor';
        this.hero.hp=Math.min(100,this.hero.hp+25);
      }
    }

    this.hero.x=newX;
    this.hero.y=newY;

    this.moveEnemies();
    this.checkEnemiesAttack();
    this.render();
  };

 this.moveEnemies=function(){
    var directions=[{dx:0,dy:-1},{dx:0,dy:1},{dx:-1,dy:0},{dx:1,dy:0},{dx:0,dy:0}];

    for(var i=0;i<this.enemies.length;i++){
      var e=this.enemies[i];
      var dir=directions[this.randInt(0,directions.length-1)];
      var newX=e.x+dir.dx;
      var newY=e.y+dir.dy;

      if(newX<0 || newX>=this.width || newY<0 || newY>=this.height) continue;

      var tileType=this.map[newY][newX].type;
      // враг может ходить по floor, sword, potion, но не на героя
      if((tileType==='floor' || tileType==='sword' || tileType==='potion') &&
         !(newX===this.hero.x && newY===this.hero.y)){
        e.x=newX;
        e.y=newY;
      }
    }
};

  this.checkEnemiesAttack=function(){
    var offsets=[{dx:0,dy:-1},{dx:0,dy:1},{dx:-1,dy:0},{dx:1,dy:0}];
    var damage=0;
    for(var i=0;i<this.enemies.length;i++){
      var e=this.enemies[i];
      for(var j=0;j<offsets.length;j++){
        var off=offsets[j];
        if(e.x+off.dx===this.hero.x && e.y+off.dy===this.hero.y){
          damage+=10;
          break;
        }
      }
    }
    if(damage>0){
      this.hero.hp-=damage;
      if(this.hero.hp<=0){
        alert("Герой погиб! Конец игры.");
        location.reload();
      }
    }
  };

this.attackAdjacentEnemies = function() {
  var offsets = [
    {dx:0, dy:-1},
    {dx:0, dy:1},
    {dx:-1, dy:0},
    {dx:1, dy:0}
  ];
  var power = this.hero.attackPower || 40;

  for (var i = 0; i < offsets.length; i++) {
    var x = this.hero.x + offsets[i].dx;
    var y = this.hero.y + offsets[i].dy;
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) continue;

    for (var j = this.enemies.length - 1; j >= 0; j--) {
      var e = this.enemies[j];
      if (e.x === x && e.y === y) {
        e.hp -= power;
        if (e.hp <= 0) {
          this.map[e.y][e.x].type = 'floor';
          this.enemies.splice(j, 1);
        }
      }
    }
  }

  this.moveEnemies();
  this.checkEnemiesAttack();
  this.render();

  // Проверяем, остались ли враги
  if (this.enemies.length === 0) {
    var self = this;
    // Даем браузеру отрисовать исчезновение врага
    setTimeout(function() {
      self.showWinModal();
    }, 50);
  }
};

// Функция для показа кастомного модального окна
this.showWinModal = function() {
  var $fieldBox = $('.field-box');
  var fieldWidth = $fieldBox.width();
  var fieldHeight = $fieldBox.height();

  var $modal = $('<div></div>').css({
    position: 'absolute',
    left: (fieldWidth / 2) + 'px',
    top: (fieldHeight / 2) + 'px',
    transform: 'translate(-50%, -50%)',
    padding: '30px',
    background: '#222',
    color: '#fff',
    border: '2px solid #fff',
    'text-align': 'center',
    'z-index': 9999
  }).html('Вы выиграли!<br><br>');

  var $button = $('<button>Новая игра</button>').css({
    padding: '10px 20px',
    'font-size': '16px',
    cursor: 'pointer'
  }).click(function() {
    location.reload();
  });

  $modal.append($button);
  $fieldBox.append($modal);
};
}