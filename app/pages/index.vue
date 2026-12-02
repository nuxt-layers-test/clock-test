<template>
  <div>
    <ClockDiagnostics endpoint="/api/clock-sample">
      <template #infrastructure-assurance><TestUtcEvidence /></template>
    </ClockDiagnostics>
  </div>
</template>
