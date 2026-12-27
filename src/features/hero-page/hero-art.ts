import type { StaticImageData } from 'next/image';
import abrams from '../../../public/art/heroes/abrams.webp';
import apollo from '../../../public/art/heroes/apollo.webp';
import baba from '../../../public/art/heroes/baba.webp';
import bebop from '../../../public/art/heroes/bebop.webp';
import billy from '../../../public/art/heroes/billy.webp';
import calico from '../../../public/art/heroes/calico.webp';
import celeste from '../../../public/art/heroes/celeste.webp';
import deadmanDanny from '../../../public/art/heroes/deadman-danny.webp';
import drifter from '../../../public/art/heroes/drifter.webp';
import dynamo from '../../../public/art/heroes/dynamo.webp';
import graves from '../../../public/art/heroes/graves.webp';
import greyTalon from '../../../public/art/heroes/grey-talon.webp';
import haze from '../../../public/art/heroes/haze.webp';
import holliday from '../../../public/art/heroes/holliday.webp';
import infernus from '../../../public/art/heroes/infernus.webp';
import ivy from '../../../public/art/heroes/ivy.webp';
import kelvin from '../../../public/art/heroes/kelvin.webp';
import ladyGeist from '../../../public/art/heroes/lady-geist.webp';
import lash from '../../../public/art/heroes/lash.webp';
import mcginnis from '../../../public/art/heroes/mcginnis.webp';
import mina from '../../../public/art/heroes/mina.webp';
import mirage from '../../../public/art/heroes/mirage.webp';
import moAndKrill from '../../../public/art/heroes/mo-and-krill.webp';
import nurseHarrow from '../../../public/art/heroes/nurse-harrow.webp';
import paige from '../../../public/art/heroes/paige.webp';
import paradox from '../../../public/art/heroes/paradox.webp';
import pocket from '../../../public/art/heroes/pocket.webp';
import ratKing from '../../../public/art/heroes/rat-king.webp';
import rem from '../../../public/art/heroes/rem.webp';
import seven from '../../../public/art/heroes/seven.webp';
import shiv from '../../../public/art/heroes/shiv.webp';
import silver from '../../../public/art/heroes/silver.webp';
import sinclair from '../../../public/art/heroes/sinclair.webp';
import solomon from '../../../public/art/heroes/solomon.webp';
import theDoorman from '../../../public/art/heroes/the-doorman.webp';
import venator from '../../../public/art/heroes/venator.webp';
import victor from '../../../public/art/heroes/victor.webp';
import vindicta from '../../../public/art/heroes/vindicta.webp';
import violet from '../../../public/art/heroes/violet.webp';
import viscous from '../../../public/art/heroes/viscous.webp';
import vyper from '../../../public/art/heroes/vyper.webp';
import warden from '../../../public/art/heroes/warden.webp';
import wraith from '../../../public/art/heroes/wraith.webp';
import yamato from '../../../public/art/heroes/yamato.webp';

const ART: ReadonlyMap<string, StaticImageData> = new Map([
  ['abrams', abrams],
  ['apollo', apollo],
  ['baba', baba],
  ['bebop', bebop],
  ['billy', billy],
  ['calico', calico],
  ['celeste', celeste],
  ['deadman-danny', deadmanDanny],
  ['drifter', drifter],
  ['dynamo', dynamo],
  ['graves', graves],
  ['grey-talon', greyTalon],
  ['haze', haze],
  ['holliday', holliday],
  ['infernus', infernus],
  ['ivy', ivy],
  ['kelvin', kelvin],
  ['lady-geist', ladyGeist],
  ['lash', lash],
  ['mcginnis', mcginnis],
  ['mina', mina],
  ['mirage', mirage],
  ['mo-and-krill', moAndKrill],
  ['nurse-harrow', nurseHarrow],
  ['paige', paige],
  ['paradox', paradox],
  ['pocket', pocket],
  ['rat-king', ratKing],
  ['rem', rem],
  ['seven', seven],
  ['shiv', shiv],
  ['silver', silver],
  ['sinclair', sinclair],
  ['solomon', solomon],
  ['the-doorman', theDoorman],
  ['venator', venator],
  ['victor', victor],
  ['vindicta', vindicta],
  ['violet', violet],
  ['viscous', viscous],
  ['vyper', vyper],
  ['warden', warden],
  ['wraith', wraith],
  ['yamato', yamato],
]);

export const findHeroArt = (slug: string): StaticImageData | undefined => ART.get(slug);
