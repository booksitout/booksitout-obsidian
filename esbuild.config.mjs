import esbuild from 'esbuild'

const isProduction = process.argv[2] === 'production'

const context = await esbuild.context({
	entryPoints: ['src/main.ts'],
	outfile: 'main.js',
	bundle: true,
	external: ['obsidian'],
	format: 'cjs',
	target: 'es2021',
	minify: isProduction,
	sourcemap: isProduction ? false : 'inline',
	define: {API_URL: JSON.stringify(process.env.BOOKSITOUT_API_URL ?? 'https://api.booksitout.com')},
})

if (isProduction) {
	await context.rebuild()
	await context.dispose()
} else {
	await context.watch()
}
