/* global scorecard, XLSX */
'use strict';
importScripts('vendor/xlsx.full.min.js','scorecard.js?v=files1');
self.onmessage = event => {
  const {id,extension,bytes} = event.data;
  try {
    const report=scorecard.evaluateFile('input.'+extension,bytes,XLSX);
    self.postMessage({id,report});
  } catch (err) {
    self.postMessage({id,error:err.message});
  }
};
