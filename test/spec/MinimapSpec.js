import '../globals';

import {
  attr as svgAttr,
  remove as domRemove,
  query as domQuery,
  queryAll as domQueryAll
} from 'min-dom';

import Diagram from 'diagram-js';

import {
  bootstrapDiagram,
  getDiagramJS,
  inject,
  insertCSS,
  withDiagramJs
} from '../TestHelper';

import { expect } from 'chai';
import { spy, stub } from 'sinon';

import minimapModule from '../../lib';
import customRendererModule from './marker-renderer';

import modelingModule from 'diagram-js/lib/features/modeling';
import moveCanvasModule from 'diagram-js/lib/navigation/movecanvas';
import moveModule from 'diagram-js/lib/features/move';
import zoomScrollModule from 'diagram-js/lib/navigation/zoomscroll';

import minimapCSS from '../../assets/diagram-js-minimap.css';

insertCSS('diagram-js-minimap.css', minimapCSS);

var viewerModules = [
  minimapModule,
  moveCanvasModule,
  zoomScrollModule,
  customRendererModule
];

var modelerModules = viewerModules.concat([
  modelingModule,
  moveModule
]);


describe('minimap', function() {

  this.timeout(5000);


  describe('viewer', function() {

    beforeEach(bootstrapDiagram({
      modules: viewerModules,
      minimap: {
        open: true
      }
    }));


    it('should show', inject(function(canvas, elementFactory) {

      // when
      var shapeA = elementFactory.createShape({
        id: 'A',
        width: 100,
        height: 300,
        x: 50,
        y: 150
      });

      canvas.addShape(shapeA, canvas.getRootElement());


      var shapeB = elementFactory.createShape({
        id: 'B',
        width: 50,
        height: 50,
        x: 775,
        y: 1175
      });

      canvas.addShape(shapeB, canvas.getRootElement());


      var shapeC = elementFactory.createShape({
        id: 'C',
        width: 300,
        height: 300,
        x: 650,
        y: -50
      });

      canvas.addShape(shapeC, canvas.getRootElement());

      // then
      expectMinimapShapeToExist('A');
      expectMinimapShapeToExist('B');
      expectMinimapShapeToExist('C');
    }));


    it('should show single element', inject(function(canvas, elementFactory) {

      // when
      var shapeA = elementFactory.createShape({
        id: 'A',
        width: 100,
        height: 300,
        x: 50,
        y: 150
      });

      canvas.addShape(shapeA, canvas.getRootElement());

      // then
      expectMinimapShapeToExist('A');
    }));


    it('should remove elements with ID', inject(function(canvas, elementFactory, minimap) {

      // when
      var shapeA = elementFactory.createShape({
        id: 'A',
        width: 100,
        height: 300,
        x: 50,
        y: 150
      });
      canvas.addShape(shapeA, canvas.getRootElement());

      var shapeB = elementFactory.createShape({
        id: 'B',
        width: 50,
        height: 50,
        x: 775,
        y: 1175
      });

      canvas.addShape(shapeB, canvas.getRootElement());

      var connection = elementFactory.createConnection({
        id: 'connection',
        source: shapeA,
        target: shapeB,
        waypoints: [
          { x: 900, y: 900 },
          { x: 1000, y: 1000 },
          { x: 1100, y: 1100 }
        ],
        marker: {
          start: true,
          mid: true,
          end: true
        }
      });

      canvas.addConnection(connection, canvas.getRootElement());

      // then
      expectMinimapConnectionToExist('connection');

      const elementsWithId = domQueryAll('marker[id]', canvas._svg);
      expect(elementsWithId).to.have.length(3);

      const minimapElementsWithId = domQueryAll('marker[id]', minimap._parent);
      expect(minimapElementsWithId).to.have.length(0);
    }));

  });


  describe('modeler', function() {

    beforeEach(bootstrapDiagram({
      modules: modelerModules,
      minimap: {
        open: true
      }
    }));


    it('should show', inject(function(canvas, modeling, elementFactory) {

      // when
      var shapeA = elementFactory.createShape({
        id: 'A',
        width: 100,
        height: 300
      });

      modeling.createShape(shapeA, { x: 100, y: 300 }, canvas.getRootElement());


      var shapeB = elementFactory.createShape({
        id: 'B',
        width: 50,
        height: 50
      });

      modeling.createShape(shapeB, { x: 800, y: 1200 }, canvas.getRootElement());


      var shapeC = elementFactory.createShape({
        id: 'C',
        width: 300,
        height: 300
      });

      modeling.createShape(shapeC, { x: 800, y: 100 }, canvas.getRootElement());

      var shapes = generateShapes(200, {
        x: -200,
        y: -50,
        width: 3000,
        height: 1000
      });

      // then
      expectMinimapShapeToExist('A');
      expectMinimapShapeToExist('B');
      expectMinimapShapeToExist('C');

      expectMinimapShapesToExist(shapes);
    }));


    it('should update', inject(function(canvas, elementFactory, modeling) {

      // given
      var parent = elementFactory.createShape({
        id: 'parent',
        width: 100,
        height: 100,
        x: 100,
        y: 100
      });

      var child = elementFactory.createShape({
        id: 'child',
        parent: parent,
        width: 50,
        height: 50,
        x: 125,
        y: 125
      });

      var rootElement = canvas.getRootElement();

      modeling.createElements([ parent, child ], { x: 100, y: 100 }, rootElement);

      expectMinimapShapeToExist('parent');
      expectMinimapShapeToExist('child');

      // when
      modeling.resizeShape(parent, { x: 50, y: 50, width: 200, height: 100 });

      // then
      expectMinimapShapeToExist('parent');
      expectMinimapShapeToExist('child');
    }));

  });


  describe('hidden elements', function() {

    beforeEach(bootstrapDiagram({
      modules: modelerModules,
      minimap: {
        open: true
      }
    }));


    it('should not show hidden element', inject(
      function(canvas, elementFactory) {

        // given
        var parent = elementFactory.createShape({
          id: 'parent', width: 300, height: 300, x: 0, y: 0
        });

        canvas.addShape(parent, canvas.getRootElement());

        // when adding a hidden child (e.g. child of a collapsed shape)
        var child = elementFactory.createShape({
          id: 'child', width: 50, height: 50, x: 20, y: 20, hidden: true
        });

        canvas.addShape(child, parent);

        // then
        expectMinimapShapeToExist('parent');
        expectMinimapShapeToNotExist('child');
      }
    ));


    it('should hide element when it becomes hidden (collapse)', inject(
      function(canvas, elementFactory, eventBus) {

        // given
        var parent = elementFactory.createShape({
          id: 'parent', width: 300, height: 300, x: 0, y: 0
        });

        canvas.addShape(parent, canvas.getRootElement());

        var child = elementFactory.createShape({
          id: 'child', width: 50, height: 50, x: 20, y: 20
        });

        canvas.addShape(child, parent);

        // assume
        expectMinimapShapeToExist('child');

        // when collapsing the parent hides its children
        child.hidden = true;

        eventBus.fire('elements.changed', { elements: [ parent, child ] });

        // then
        expectMinimapShapeToNotExist('child');
      }
    ));


    it('should show element again when it becomes visible (expand)', inject(
      function(canvas, elementFactory, eventBus) {

        // given
        var parent = elementFactory.createShape({
          id: 'parent', width: 300, height: 300, x: 0, y: 0
        });

        canvas.addShape(parent, canvas.getRootElement());

        var child = elementFactory.createShape({
          id: 'child', width: 50, height: 50, x: 20, y: 20, hidden: true
        });

        canvas.addShape(child, parent);

        // assume
        expectMinimapShapeToNotExist('child');

        // when expanding the parent shows its children again
        child.hidden = false;

        eventBus.fire('elements.changed', { elements: [ parent, child ] });

        // then
        expectMinimapShapeToExist('child');
      }
    ));

  });


  describe('canvas.resized', function() {

    beforeEach(bootstrapDiagram({
      modules: viewerModules,
      minimap: {
        open: true
      }
    }));


    it('should not update if not present in DOM', inject(
      function(canvas, eventBus, minimap) {

        // given
        var updateSpy = spy(minimap, '_update');

        // when
        domRemove(canvas.getContainer());

        eventBus.fire('canvas.resized');

        // then
        expect(updateSpy).to.not.have.been.called;
      }
    ));
  });


  describe('update', function() {

    it('should not error on viewbox changed', function() {
      var diagram = new Diagram({
        modules: modelerModules
      });

      var canvas = diagram.get('canvas');

      canvas.viewbox({
        x: 0,
        y: 0,
        width: 100,
        height: 100
      });
    });


    it('should not error on viewbox changed (malformed values)', function() {
      var diagram = new Diagram({
        modules: modelerModules
      });

      var canvas = diagram.get('canvas');

      canvas.viewbox({
        x: 0,
        y: 0,
        width: Infinity,
        height: Infinity
      });
    });

  });


  describe('zoom slider', function() {

    describe('default', function() {

      beforeEach(bootstrapDiagram({
        modules: viewerModules,
        minimap: { open: true }
      }));

      it('should be opt-in', inject(function(minimap) {
        expect(domQuery('.zoom-slider', minimap._parent)).to.be.null;
      }));

    });

    describe('enabled', function() {

      beforeEach(bootstrapDiagram({
        modules: viewerModules,
        minimap: { zoomSlider: { min: 0.1, max: 5 } }
      }));

      it('should appear only when open and update each time it opens', inject(function(minimap, canvas) {
        var slider = domQuery('input[type="range"]', minimap._parent);

        expect(slider.getClientRects().length).to.equal(0);
        expect(slider.min).to.equal('10');
        expect(slider.max).to.equal('500');

        canvas.zoom(0.65);
        minimap.open();

        expect(slider.getClientRects().length).to.be.greaterThan(0);
        expect(slider.value).to.equal('65');
        expect(slider.getAttribute('aria-valuetext')).to.equal('65%');

        minimap.close();
        expect(slider.getClientRects().length).to.equal(0);
      }));

      it('should zoom the diagram about the current canvas center', inject(function(minimap, canvas) {
        minimap.open();
        var slider = domQuery('input[type="range"]', minimap._parent),
            previous = canvas.viewbox();

        slider.value = '137';
        slider.dispatchEvent(new Event('input'));

        var current = canvas.viewbox();
        expect(current.scale).to.equal(1.37);
        expect(current.x + current.width / 2).to.be.closeTo(previous.x + previous.width / 2, 0.01);
        expect(current.y + current.height / 2).to.be.closeTo(previous.y + previous.height / 2, 0.01);
        expect(slider.getAttribute('aria-valuetext')).to.equal('137%');
      }));

      it('should track diagram zoom set by other controls', inject(function(minimap, canvas) {
        minimap.open();
        var slider = domQuery('input[type="range"]', minimap._parent);

        canvas.zoom(2.45);

        expect(slider.value).to.equal('245');
        expect(slider.getAttribute('aria-valuetext')).to.equal('245%');
        expect(slider.nextElementSibling.textContent).to.equal('245%');
      }));

    });

  });


  describe('toggle', function() {

    describe('closed', function() {

      beforeEach(bootstrapDiagram({
        modules: viewerModules
      }));


      it('should be button', inject(function(minimap) {

        // when
        var toggle = minimap._toggle;

        // then
        expect(toggle.tagName).to.eql('BUTTON');
        expect(toggle.type).to.eql('button');
      }));


      it('should be focusable', inject(function(minimap) {

        // when
        minimap._toggle.focus();

        // then
        expect(document.activeElement).to.equal(minimap._toggle);
      }));


      it('should be collapsed initially', inject(function(minimap) {

        // then
        expect(minimap._toggle.getAttribute('aria-expanded')).to.eql('false');
      }));


      it('should keep <aria-expanded> in sync on click', inject(function(minimap) {

        // when
        minimap._toggle.click();

        // then
        expect(minimap._toggle.getAttribute('aria-expanded')).to.eql('true');

        // when
        minimap._toggle.click();

        // then
        expect(minimap._toggle.getAttribute('aria-expanded')).to.eql('false');
      }));

    });


    describe('open', function() {

      beforeEach(bootstrapDiagram({
        modules: viewerModules,
        minimap: {
          open: true
        }
      }));


      it('should be expanded initially', inject(function(minimap) {

        // then
        expect(minimap._toggle.getAttribute('aria-expanded')).to.eql('true');
      }));

    });

  });


  describe('pointer navigation', function() {

    beforeEach(bootstrapDiagram({
      modules: viewerModules,
      minimap: {
        open: true
      }
    }));

    beforeEach(inject(function(minimap) {

      // Synthetic pointer events do not register an active pointer in the browser.
      stub(minimap._parent, 'setPointerCapture');
    }));


    it('should drag the diagram with the mouse', inject(function(eventBus, minimap) {
      var listener = spy();

      eventBus.on('canvas.viewbox.changing', listener);

      triggerPointerEvent('pointerdown', minimap._svg, { pointerType: 'mouse' });
      triggerPointerEvent('pointermove', minimap._parent, { pointerType: 'mouse', clientX: 90 });
      triggerPointerEvent('pointermove', minimap._parent, { pointerType: 'mouse', clientX: 100 });
      triggerPointerEvent('pointerup', minimap._parent, { pointerType: 'mouse', clientX: 100 });

      // The initial click centers the viewbox, followed by two moves.
      expect(listener).to.have.been.calledThrice;
    }));


    it('should move the viewbox continuously during a touch drag', inject(function(canvas, minimap) {
      var initialX = canvas.viewbox().x;

      triggerPointerEvent('pointerdown', minimap._viewportDom);
      expect(canvas.viewbox().x).to.equal(initialX);

      triggerPointerEvent('pointermove', minimap._parent, { clientX: 100 });
      var movedX = canvas.viewbox().x;

      expect(movedX).to.be.greaterThan(initialX);

      triggerPointerEvent('pointermove', minimap._parent, { clientX: 120 });
      expect(canvas.viewbox().x).to.be.greaterThan(movedX);

      triggerPointerEvent('pointerup', minimap._parent, { clientX: 120 });
      var releasedX = canvas.viewbox().x;

      triggerPointerEvent('pointermove', minimap._parent, { clientX: 140 });
      expect(canvas.viewbox().x).to.equal(releasedX);
    }));


    it('should still center the viewbox with a tap', inject(function(eventBus, minimap) {
      var listener = spy();

      eventBus.on('canvas.viewbox.changing', listener);

      triggerPointerEvent('pointerdown', minimap._viewportDom);
      triggerPointerEvent('pointerup', minimap._parent);

      expect(listener).to.have.been.calledOnce;
    }));


    it('should navigate when a touch lands on the map background', inject(function(canvas, minimap) {
      var initialX = canvas.viewbox().x;

      triggerPointerEvent('pointerdown', minimap._map);
      triggerPointerEvent('pointerup', minimap._parent);

      expect(canvas.viewbox().x).not.to.equal(initialX);
    }));


    it('should ignore a second finger and reset after cancellation', inject(function(eventBus, minimap) {
      var listener = spy();

      eventBus.on('canvas.viewbox.changing', listener);

      triggerPointerEvent('pointerdown', minimap._viewportDom);
      triggerPointerEvent('pointerdown', minimap._svg, { isPrimary: false, pointerId: 2 });
      triggerPointerEvent('pointermove', minimap._parent, { isPrimary: false, pointerId: 2, clientX: 100 });
      triggerPointerEvent('pointercancel', minimap._parent);
      triggerPointerEvent('pointermove', minimap._parent, { clientX: 120 });

      expect(listener).not.to.have.been.called;

      triggerPointerEvent('pointerdown', minimap._viewportDom, { pointerId: 3 });
      triggerPointerEvent('pointermove', minimap._parent, { pointerId: 3, clientX: 100 });
      triggerPointerEvent('pointerup', minimap._parent, { pointerId: 3, clientX: 100 });

      expect(listener).to.have.been.calledOnce;
    }));

  });


  describe('planes', function() {
    beforeEach(bootstrapDiagram({
      modules: viewerModules,
      minimap: {
        open: true
      }
    }));

    withDiagramJs('>=8')('should only show elements of active plane',
      inject(function(canvas, elementFactory) {

        // given
        var rootA = elementFactory.createRoot({
          id: 'rootA'
        });
        var shapeA = elementFactory.createShape({
          id: 'A',
          width: 100,
          height: 300,
          x: 50,
          y: 150
        });

        canvas.addRootElement(rootA);
        canvas.addShape(shapeA, rootA);

        var rootB = elementFactory.createRoot({
          id: 'rootB'
        });
        var shapeB = elementFactory.createShape({
          id: 'B',
          width: 100,
          height: 300,
          x: 50,
          y: 150
        });

        canvas.addRootElement(rootB);
        canvas.addShape(shapeB, rootB);
        canvas.setRootElement(rootA);

        // assume
        expectMinimapShapeToExist('A');
        expectMinimapShapeToNotExist('B');

        // when
        canvas.setRootElement(rootB);

        // then
        expectMinimapShapeToNotExist('A');
        expectMinimapShapeToExist('B');
      }));


    withDiagramJs('^7.4')('should only show elements of active plane',
      inject(function(canvas, elementFactory) {

        // given
        var rootA = elementFactory.createRoot({
          id: 'rootA'
        });
        var shapeA = elementFactory.createShape({
          id: 'A',
          width: 100,
          height: 300,
          x: 50,
          y: 150
        });

        canvas.createPlane('A', rootA);
        canvas.addShape(shapeA, rootA);

        var rootB = elementFactory.createRoot({
          id: 'rootB'
        });
        var shapeB = elementFactory.createShape({
          id: 'B',
          width: 100,
          height: 300,
          x: 50,
          y: 150
        });

        canvas.createPlane('B', rootB);
        canvas.addShape(shapeB, rootB);
        canvas.setActivePlane('A');

        // assume
        expectMinimapShapeToExist('A');
        expectMinimapShapeToNotExist('B');

        // when
        canvas.setActivePlane('B');

        // then
        expectMinimapShapeToNotExist('A');
        expectMinimapShapeToExist('B');
      }));

  });

});


// helpers /////////////////

function generateShapes(count, viewport) {

  return getDiagramJS().invoke(function(canvas, elementFactory, modeling) {
    var rootElement = canvas.getRootElement(),
        shape;

    var shapes = [];

    for (var i = 0; i < count; i++) {
      shape = elementFactory.createShape({
        id: 'shape' + i,
        width: random(10, 300),
        height: random(10, 200),
      });

      shapes.push(modeling.createShape(shape, {
        x: random(viewport.x, viewport.width),
        y: random(viewport.y, viewport.height)
      }, rootElement));
    }

    return shapes;
  });
}

function random(start, end) {
  return Math.round(Math.random() * (end - start) + start);
}

function triggerPointerEvent(type, target, options) {
  target.dispatchEvent(new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    pointerType: 'touch',
    isPrimary: true,
    pointerId: 1,
    clientX: 80,
    clientY: 20,
    ...options
  }));
}

function expectMinimapShapeToExist(id) {
  getDiagramJS().invoke(function(elementRegistry, minimap) {
    var element = elementRegistry.get(id);

    expect(element).to.exist;

    var minimapShape = domQuery(`g[id^="djs-minimap-${id}"]`, minimap._parent);

    expect(minimapShape).to.exist;

    var transform = svgAttr(minimapShape, 'transform');

    var translate = transform.replace('translate(', '').replace(')', '').split(' ');

    var x = parseInt(translate[0], 10),
        y = parseInt(translate[1], 10);

    var parentX = element.parent.x || 0,
        parentY = element.parent.y || 0;

    expect(x).to.equal(element.x - parentX);
    expect(y).to.equal(element.y - parentY);
  });
}

function expectMinimapConnectionToExist(id) {
  getDiagramJS().invoke(function(elementRegistry, minimap) {
    var element = elementRegistry.get(id);

    expect(element).to.exist;

    var minimapShape = domQuery(`g[id^="djs-minimap-${id}"]`, minimap._parent);

    expect(minimapShape).to.exist;
  });
}


function expectMinimapShapeToNotExist(id) {
  getDiagramJS().invoke(function(elementRegistry, minimap) {
    var element = elementRegistry.get(id);

    expect(element).to.exist;

    var minimapShape = domQuery(`g[id^="djs-minimap-${id}-"]`, minimap._parent);

    expect(minimapShape).to.not.exist;
  });
}

function expectMinimapShapesToExist(shapes) {
  shapes.forEach(function(shape) {
    var id = shape.id;

    expectMinimapShapeToExist(id);
  });
}