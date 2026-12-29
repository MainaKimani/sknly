import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { product, variation } from '../../testing';
import { Bag, MOST } from './bag';

describe('the bag', () => {
  const open = () => {
    TestBed.resetTestingModule();
    const bag = TestBed.inject(Bag);
    TestBed.inject(ApplicationRef).tick();
    return bag;
  };
  beforeEach(() => localStorage.clear());

  it('adds up, and is still there on the next visit', () => {
    const bag = open();
    bag.add(product(), variation('a'), null);
    bag.add(product(), variation('a'), null);
    bag.add(product(), variation('b', {}, { price: 250 }), null);
    expect([bag.count(), bag.total()]).toEqual([3, 2250]);
    bag.remove('b');
    expect(open().total()).toBe(2000);
  });

  it('keeps quantities between one and the most', () => {
    const bag = open();
    bag.add(product(), variation('a'), null);
    bag.setQuantity('a', 0);
    expect(bag.count()).toBe(1);
    bag.setQuantity('a', 999);
    expect(bag.count()).toBe(MOST);
  });

  it('begins empty when what was kept cannot be read', () => {
    for (const kept of ['{', '{"a":1}', '[null,{"variation":"a","quantity":-1}]']) {
      localStorage.setItem('bag', kept);
      expect(open().lines()).toEqual([]);
    }
  });
});
