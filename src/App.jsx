import React, { useRef, useEffect, useState } from 'react';
import './App.css';

const App = () => {
  const canvasRef = useRef(null);

  // Parameters
  const [initialSpeed, setInitialSpeed] = useState(63);
  const [angle, setAngle] = useState(65);
  const [cannonHoriz, setCannonHoriz] = useState(0);
  const [cannonVert, setCannonVert] = useState(0);
  const [targetHoriz, setTargetHoriz] = useState(100);
  const [targetVert, setTargetVert] = useState(0);

  const [showVectors, setShowVectors] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [showPath, setShowPath] = useState(true);
  const [airResistance, setAirResistance] = useState(false);

  const [projectile, setProjectile] = useState(null);
  const [trajectory, setTrajectory] = useState([]);
  const [time, setTime] = useState(0);
  const [currentVx, setCurrentVx] = useState(0);
  const [currentVy, setCurrentVy] = useState(0);

  const SCALE = 3;
  const GRAVITY = 9.81;
  const WIDTH = 1500;
  const HEIGHT = 500;
  const groundY = HEIGHT - 120;

  const cannonBaseX = 100 + cannonHoriz * SCALE;
  const cannonBaseY = groundY - cannonVert * SCALE;
  const targetX = 100 + (cannonHoriz + targetHoriz) * SCALE;
  const targetY = groundY - targetVert * SCALE;

  const fireProjectile = () => {
    if (projectile) return;

    const rad = (angle * Math.PI) / 180;
    const vx = initialSpeed * Math.cos(rad);
    const vy = initialSpeed * Math.sin(rad);

    setCurrentVx(vx.toFixed(1));
    setCurrentVy(vy.toFixed(1));

    setProjectile({
      x: cannonHoriz + Math.cos(rad) * 10,
      y: cannonVert + Math.sin(rad) * 10,
      vx,
      vy,
    });
    setTrajectory([]);
    setTime(0);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleMouseMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const dx = mouseX - cannonBaseX;
      const dy = mouseY - cannonBaseY;

      let newAngle = Math.atan2(-dy, dx) * (180 / Math.PI);
      if (newAngle < 0) newAngle = 0;
      if (newAngle > 90) newAngle = 90;

      setAngle(Math.round(newAngle));
    };

    const handleCanvasClick = () => {
      fireProjectile();
    };

    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('click', handleCanvasClick);

    return () => {
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('click', handleCanvasClick);
    };
  }, [angle, projectile, initialSpeed, cannonHoriz, cannonVert]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let animId;

    const draw = () => {
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      const grad = ctx.createLinearGradient(0, 0, 0, groundY);
      grad.addColorStop(0, '#FFB366');
      grad.addColorStop(0.5, '#FF9966');
      grad.addColorStop(1, '#FFCC99');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, WIDTH, groundY);

      ctx.fillStyle = '#D2B48C';
      ctx.fillRect(0, groundY, WIDTH, HEIGHT - groundY);

      if (showGrid) {
        ctx.strokeStyle = '#CCC';
        ctx.lineWidth = 1;
        for (let x = 100; x < WIDTH; x += 50 * SCALE) {
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, groundY); ctx.stroke();
        }
        for (let y = groundY; y > 0; y -= 50 * SCALE) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WIDTH, y); ctx.stroke();
        }
      }

      ctx.fillStyle = '#000';
      ctx.font = '14px Arial';
      ctx.fillText('100 m', 10, 50);
      ctx.fillText('50 m', 10, groundY - 100);

      ctx.font = '12px Arial';
      for (let i = 0; i <= 300; i += 50) {
        const px = 100 + (cannonHoriz + i) * SCALE;
        ctx.fillText(`${i} m`, px - 15, groundY + 20);
        ctx.beginPath(); ctx.moveTo(px, groundY); ctx.lineTo(px, groundY + 10); ctx.stroke();
      }

      ctx.fillStyle = '#FF0000';
      ctx.beginPath();
      ctx.arc(targetX, targetY - 20, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(targetX, targetY - 20, 12, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#8B4513';
      ctx.fillRect(cannonBaseX - 30, groundY - 10, 60, 20);
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.arc(cannonBaseX - 20, groundY + 5, 10, 0, Math.PI * 2);
      ctx.arc(cannonBaseX + 20, groundY + 5, 10, 0, Math.PI * 2);
      ctx.fill();

      const rad = (angle * Math.PI) / 180;
      ctx.save();
      ctx.translate(cannonBaseX, cannonBaseY);
      ctx.rotate(-rad);
      ctx.fillStyle = '#555555';
      ctx.fillRect(0, -10, 60, 20);
      ctx.restore();

      if (projectile) {
        const dt = 0.05;
        let newX = projectile.x + projectile.vx * dt;
        let newY = projectile.y + projectile.vy * dt - 0.5 * GRAVITY * dt * dt;
        let newVy = projectile.vy - GRAVITY * dt;

        if (airResistance) {
          const drag = 0.1;
          newVy -= drag * projectile.vy * dt;
          newX += projectile.vx * dt * (1 - drag * dt);
        }

        setTime(prev => prev + dt);

        if (newY >= 0) {
          setProjectile({ ...projectile, x: newX, y: newY, vy: newVy });
          setTrajectory(prev => [...prev, { x: 100 + newX * SCALE, y: groundY - newY * SCALE }]);

          if (showPath) {
            ctx.strokeStyle = airResistance ? '#00AA00' : '#0066FF';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(cannonBaseX + Math.cos(-rad) * 60, cannonBaseY + Math.sin(-rad) * 60);
            trajectory.forEach(p => ctx.lineTo(p.x, p.y));
            ctx.lineTo(100 + newX * SCALE, groundY - newY * SCALE);
            ctx.stroke();
          }

          ctx.fillStyle = '#333';
          ctx.beginPath();
          ctx.arc(100 + newX * SCALE, groundY - newY * SCALE, 8, 0, Math.PI * 2);
          ctx.fill();

          if (showVectors) {
            const px = 100 + newX * SCALE;
            const py = groundY - newY * SCALE;
            ctx.strokeStyle = '#FF0000'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + projectile.vx * 2, py); ctx.stroke();
            ctx.strokeStyle = '#00FF00';
            ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py - newVy * 2); ctx.stroke();
          }

          setCurrentVx(projectile.vx.toFixed(1));
          setCurrentVy(newVy.toFixed(1));
        } else {
          setProjectile(null);
          setTrajectory([]);
        }
      }

      animId = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animId);
  }, [initialSpeed, angle, cannonHoriz, cannonVert, targetHoriz, targetVert, showVectors, showGrid, showPath, airResistance, projectile, trajectory, time]);

  return (
    <div className="app">
      <div className="top-bar">
        <label><input type="checkbox" checked={showVectors} onChange={e => setShowVectors(e.target.checked)} /> Velocity Vectors</label>
        <label><input type="checkbox" checked={showGrid} onChange={e => setShowGrid(e.target.checked)} /> Grid</label>
        <label><input type="checkbox" checked={showPath} onChange={e => setShowPath(e.target.checked)} /> Projectile Path</label>
        <label><input type="checkbox" checked={airResistance} onChange={e => setAirResistance(e.target.checked)} /> Air Resistance</label>
      </div>

      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="simulation-canvas" />

      <div className="controls">
        <button className="fire-button" onClick={fireProjectile} disabled={!!projectile}>
          🔥 FIRE
        </button>

        <div className="info-box">
          <span>Speed {initialSpeed.toFixed(1)} m/s</span>
          <span>Speed Components Vx {currentVx} m/s Vy {currentVy} m/s</span>
        </div>

        <div className="sliders">
          <div className="group">
            <h3>Cannon Velocity</h3>
            <label>Initial Speed <input type="range" min="10" max="100" value={initialSpeed} onChange={e => setInitialSpeed(+e.target.value)} /><span>{initialSpeed} m/s</span></label>
            <label>Angle <input type="range" min="0" max="90" value={angle} onChange={e => setAngle(+e.target.value)} /><span>{angle} °</span></label>
          </div>

          <div className="group">
            <h3>Cannon Position</h3>
            <label>Vertical <input type="range" min="-50" max="50" value={cannonVert} onChange={e => setCannonVert(+e.target.value)} /><span>{cannonVert} m</span></label>
            <label>Horizontal <input type="range" min="-50" max="50" value={cannonHoriz} onChange={e => setCannonHoriz(+e.target.value)} /><span>{cannonHoriz} m</span></label>
          </div>

          <div className="group">
            <h3>Target Position</h3>
            <label>Vertical <input type="range" min="-50" max="50" value={targetVert} onChange={e => setTargetVert(+e.target.value)} /><span>{targetVert} m</span></label>
            <label>Horizontal <input type="range" min="50" max="300" value={targetHoriz} onChange={e => setTargetHoriz(+e.target.value)} /><span>{targetHoriz} m</span></label>
          </div>
        </div>

        
      </div>
    </div>
  );
};

export default App;